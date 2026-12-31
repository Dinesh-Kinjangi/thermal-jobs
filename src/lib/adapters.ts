import { fetchJson, fetchText } from "./http";
import { safeHttpUrl, safeJobs2WebBase, safeSuccessFactorsHost, safeToken, safeWorkdayHost } from "./safe-url";
import { stripHtml } from "./text";
import type { RawJob, SourceConfig } from "./types";

function job(partial: Omit<RawJob, "description"> & { description?: string }): RawJob {
  return { ...partial, description: stripHtml(partial.description || "") };
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .trim();
}

function assertSourceTarget(source: SourceConfig) {
  if (source.kind !== "amazon" && source.kind !== "arbeitnow" && source.kind !== "manual" && !safeToken(source.token)) {
    throw new Error("Source token is not a public board id");
  }
  if (source.kind === "workday" && (!source.workday || !safeWorkdayHost(source.workday.host))) {
    throw new Error("Workday host is not allowed");
  }
  if (source.kind === "successfactors" && (!source.successfactors || !safeSuccessFactorsHost(source.successfactors.host))) {
    throw new Error("SuccessFactors host is not allowed");
  }
  if (source.kind === "jobs2web" && (!source.jobs2web || !safeJobs2WebBase(source.jobs2web.baseUrl))) {
    throw new Error("Jobs2Web base URL is not allowed");
  }
}

export async function fetchSource(source: SourceConfig): Promise<RawJob[]> {
  assertSourceTarget(source);
  switch (source.kind) {
    case "greenhouse":
      return fetchGreenhouse(source);
    case "lever":
      return fetchLever(source);
    case "ashby":
      return fetchAshby(source);
    case "smartrecruiters":
      return fetchSmartRecruiters(source);
    case "workable":
      return fetchWorkable(source);
    case "recruitee":
      return fetchRecruitee(source);
    case "teamtailor":
      return fetchTeamtailor(source);
    case "personio":
      return fetchPersonio(source);
    case "workday":
      return fetchWorkday(source);
    case "successfactors":
      return fetchSuccessFactors(source);
    case "jobs2web":
      return fetchJobs2Web(source);
    case "amazon":
      return fetchAmazon(source);
    case "arbeitnow":
      return fetchArbeitnow(source);
    default:
      throw new Error(`Unsupported source kind ${source.kind}`);
  }
}

async function fetchGreenhouse(source: SourceConfig): Promise<RawJob[]> {
  const data = await fetchJson<{ jobs?: Array<Record<string, unknown>> }>(
    `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(source.token)}/jobs?content=true`,
  );
  return (data.jobs || []).map((j) =>
    job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: String(j.id),
      title: String(j.title || ""),
      company: source.name,
      location: String((j.location as { name?: string } | undefined)?.name || ""),
      url: String(j.absolute_url || ""),
      applyUrl: String(j.absolute_url || ""),
      description: String(j.content || ""),
      postedAt: (j.updated_at as string) || (j.created_at as string) || null,
    }),
  );
}

async function fetchLever(source: SourceConfig): Promise<RawJob[]> {
  const data = await fetchJson<Array<Record<string, unknown>>>(
    `https://api.lever.co/v0/postings/${encodeURIComponent(source.token)}?mode=json`,
  );
  return (Array.isArray(data) ? data : []).map((j) => {
    const cats = (j.categories || {}) as { location?: string; commitment?: string };
    return job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: String(j.id),
      title: String(j.text || ""),
      company: source.name,
      location: String(cats.location || ""),
      url: String(j.hostedUrl || j.applyUrl || ""),
      applyUrl: String(j.applyUrl || j.hostedUrl || ""),
      description: String(j.descriptionPlain || j.description || ""),
      postedAt: j.createdAt ? new Date(Number(j.createdAt)).toISOString() : null,
      employmentType: cats.commitment,
    });
  });
}

async function fetchAshby(source: SourceConfig): Promise<RawJob[]> {
  const data = await fetchJson<{ jobs?: Array<Record<string, unknown>> }>(
    `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(source.token)}?includeCompensation=true`,
  );
  return (data.jobs || []).map((j) =>
    job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: String(j.id),
      title: String(j.title || ""),
      company: source.name,
      location: String(j.location || ""),
      url: String(j.jobUrl || j.applyUrl || ""),
      applyUrl: String(j.applyUrl || j.jobUrl || ""),
      description: String(j.descriptionHtml || j.descriptionPlain || ""),
      postedAt: (j.publishedAt as string) || null,
      employmentType: String(j.employmentType || ""),
    }),
  );
}

function candidateTitle(title: string): boolean {
  return /\b(thermal|cooling|cfd|heat transfer|cold plate|heat sink|fluids?|mechanical|hardware)\b/i.test(title);
}

async function fetchSmartRecruiters(source: SourceConfig): Promise<RawJob[]> {
  const listed: Array<Record<string, unknown>> = [];
  for (let offset = 0; offset < 2000; offset += 100) {
    const data = await fetchJson<{ content?: Array<Record<string, unknown>>; totalFound?: number }>(
      `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(source.token)}/postings?limit=100&offset=${offset}`,
    );
    const rows = data.content || [];
    listed.push(...rows);
    if (rows.length < 100 || listed.length >= (data.totalFound || 0)) break;
  }

  const out: RawJob[] = [];
  for (const j of listed) {
    const title = String(j.name || "");
    if (!candidateTitle(title)) continue;
    const loc = (j.location || {}) as { city?: string; country?: string; region?: string };
    const location = [loc.city, loc.region, loc.country].filter(Boolean).join(", ");
    const id = String(j.id || j.uuid || "");
    let description = title;
    let applyUrl = `https://jobs.smartrecruiters.com/${source.token}/${id}`;
    try {
      const detail = await fetchJson<Record<string, unknown>>(
        `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(source.token)}/postings/${encodeURIComponent(id)}`,
      );
      const jobAd = (detail.jobAd || {}) as { sections?: Record<string, { text?: string }> };
      description = Object.values(jobAd.sections || {})
        .map((s) => s?.text || "")
        .join(" ");
      applyUrl = String(detail.applyUrl || detail.postingUrl || applyUrl);
    } catch {
      // Keep the listing if the detail page fails.
    }
    out.push(
      job({
        sourceId: source.id,
        sourceName: source.name,
        externalId: id,
        title,
        company: source.name,
        location,
        url: applyUrl,
        applyUrl,
        description,
        postedAt: (j.releasedDate as string) || null,
        employmentType: String(((j.typeOfEmployment || {}) as { label?: string }).label || ""),
      }),
    );
  }
  return out;
}

async function fetchWorkable(source: SourceConfig): Promise<RawJob[]> {
  const data = await fetchJson<{ jobs?: Array<Record<string, unknown>> }>(
    `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(source.token)}`,
  );
  return (data.jobs || []).map((j) =>
    job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: String(j.shortcode || j.id || j.title),
      title: String(j.title || ""),
      company: source.name,
      location: [j.city, j.state, j.country].filter(Boolean).join(", "),
      url: String(j.url || j.application_url || ""),
      applyUrl: String(j.application_url || j.url || ""),
      description: String(j.description || ""),
      postedAt: (j.published_on as string) || (j.created_at as string) || null,
      employmentType: String(j.employment_type || ""),
    }),
  );
}

async function fetchRecruitee(source: SourceConfig): Promise<RawJob[]> {
  const data = await fetchJson<{ offers?: Array<Record<string, unknown>> }>(`https://${source.token}.recruitee.com/api/offers/`);
  return (data.offers || []).map((j) =>
    job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: String(j.id),
      title: String(j.title || ""),
      company: source.name,
      location: String(j.location || j.city || ""),
      url: String(j.careers_url || j.url || ""),
      applyUrl: String(j.careers_apply_url || j.careers_url || ""),
      description: String(j.description || ""),
      postedAt: (j.published_at as string) || (j.created_at as string) || null,
    }),
  );
}

async function fetchTeamtailor(source: SourceConfig): Promise<RawJob[]> {
  const xml = await fetchText(`https://${source.token}.teamtailor.com/jobs.rss`);
  return parseRss(source, xml);
}

async function fetchPersonio(source: SourceConfig): Promise<RawJob[]> {
  const urls = [
    `https://${source.token}.jobs.personio.de/xml?language=en`,
    `https://${source.token}.jobs.personio.com/xml?language=en`,
  ];
  let xml = "";
  let lastErr = "Personio feed not found";
  for (const url of urls) {
    try {
      xml = await fetchText(url);
      if (xml.includes("<position>")) break;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  if (!xml.includes("<position>")) throw new Error(lastErr);
  const positions = [...xml.matchAll(/<position>([\s\S]*?)<\/position>/g)];
  return positions.map((m, i) => {
    const block = m[1];
    const pick = (tag: string) => {
      const hit = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return hit ? stripHtml(decodeXml(hit[1])) : "";
    };
    const id = pick("id") || String(i);
    const url = `https://${source.token}.jobs.personio.de/job/${id}`;
    return job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: id,
      title: pick("name") || pick("title"),
      company: source.name,
      location: pick("office") || pick("location"),
      url,
      applyUrl: url,
      description: pick("jobDescriptions") || pick("description"),
      postedAt: pick("createdAt") || null,
    });
  });
}

async function fetchWorkday(source: SourceConfig): Promise<RawJob[]> {
  if (!source.workday) throw new Error("Workday config missing");
  const { host, tenant, site } = source.workday;
  const seen = new Set<string>();
  const listed: Array<Record<string, unknown>> = [];
  for (const searchText of ["thermal", "cooling", "CFD"]) {
    for (let offset = 0; offset < 60; offset += 20) {
      const data = await fetchJson<{ jobPostings?: Array<Record<string, unknown>>; total?: number }>(
        `https://${host}/wday/cxs/${tenant}/${site}/jobs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText }),
        },
      );
      const rows = data.jobPostings || [];
      for (const row of rows) {
        const path = String(row.externalPath || row.title || "");
        if (!path || seen.has(path)) continue;
        seen.add(path);
        listed.push(row);
      }
      if (rows.length < 20) break;
    }
  }

  const out: RawJob[] = [];
  for (const j of listed) {
    const path = String(j.externalPath || "");
    const url = `https://${host}/${site}${path}`;
    let description = String(j.title || "");
    let location = String(j.locationsText || "");
    let postedAt: string | null = null;
    if (path && candidateTitle(String(j.title || ""))) {
      try {
        const detail = await fetchJson<{ jobPostingInfo?: Record<string, unknown> }>(
          `https://${host}/wday/cxs/${tenant}/${site}${path}`,
        );
        const info = detail.jobPostingInfo || {};
        description = String(info.jobDescription || description);
        location = String(info.location || location);
        postedAt = (info.startDate as string) || null;
      } catch {
        // Keep the search hit if the detail page fails.
      }
    }
    out.push(
      job({
        sourceId: source.id,
        sourceName: source.name,
        externalId: path || String(j.title),
        title: String(j.title || ""),
        company: source.name,
        location,
        url,
        applyUrl: url,
        description,
        postedAt,
      }),
    );
  }
  return out;
}

async function fetchSuccessFactors(source: SourceConfig): Promise<RawJob[]> {
  if (!source.successfactors) throw new Error("SuccessFactors config missing");
  const { host, company } = source.successfactors;
  const xml = await fetchText(
    `https://${host}/career?company=${encodeURIComponent(company)}&career_ns=job_listing_summary&resultType=XML`,
  );
  const blocks = [...xml.matchAll(/<Job>([\s\S]*?)<\/Job>/g)];
  if (!blocks.length) throw new Error("SuccessFactors feed returned no jobs");
  return blocks.map((match, i) => {
    const block = match[1];
    const pick = (tag: string) => {
      const hit = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return hit ? decodeXml(hit[1]) : "";
    };
    const id = pick("ReqId") || String(i);
    const title = stripHtml(pick("JobTitle"));
    const description = pick("Job-Description");
    const url = `https://${host}/career?company=${encodeURIComponent(company)}&career_job_req_id=${encodeURIComponent(id)}`;
    return job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: id,
      title,
      company: source.name,
      location: locationFromText(`${title} ${stripHtml(description).slice(0, 400)}`),
      url,
      applyUrl: url,
      description,
      postedAt: null,
    });
  });
}

async function fetchJobs2Web(source: SourceConfig): Promise<RawJob[]> {
  if (!source.jobs2web) throw new Error("Jobs2Web config missing");
  const base = source.jobs2web.baseUrl.replace(/\/$/, "");
  let xml = "";
  let lastErr = "Jobs2Web feed not found";
  for (const path of ["/rss.xml", "/sitemal.xml"]) {
    try {
      xml = await fetchText(`${base}${path}`);
      if (xml.includes("<item>")) break;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  if (!xml.includes("<item>")) throw new Error(lastErr);
  return parseRss(source, xml);
}

function parseRss(source: SourceConfig, xml: string): RawJob[] {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  return items.map((m, i) => {
    const block = m[1];
    const pick = (tag: string) => {
      const hit = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return hit ? decodeXml(hit[1]) : "";
    };
    const rawTitle = stripHtml(pick("title"));
    const locMatch = rawTitle.match(/^(.*)\s+\(([^)]+)\)\s*$/);
    const title = locMatch ? locMatch[1].trim() : rawTitle;
    const location = pick("g:location") || (locMatch ? locMatch[2] : "");
    const link = pick("link") || pick("guid");
    return job({
      sourceId: source.id,
      sourceName: source.name,
      externalId: pick("g:id") || pick("guid") || link || String(i),
      title,
      company: source.name,
      location,
      url: link,
      applyUrl: link,
      description: pick("description"),
      postedAt: pick("pubDate") ? new Date(pick("pubDate")).toISOString() : null,
    });
  });
}

function locationFromText(text: string): string {
  const hit = text.match(/\b([A-Z][A-Za-z .'-]+,\s*(?:[A-Z]{2}|[A-Za-z ]+))\b/);
  return hit ? hit[1] : "";
}

async function fetchAmazon(source: SourceConfig): Promise<RawJob[]> {
  const out: RawJob[] = [];
  const seen = new Set<string>();
  for (const query of ["thermal", "cooling"]) {
    for (let offset = 0; offset < 200; offset += 100) {
      const data = await fetchJson<{ jobs?: Array<Record<string, unknown>> }>(
        `https://www.amazon.jobs/en/search.json?base_query=${encodeURIComponent(query)}&result_limit=100&offset=${offset}`,
      );
      const rows = data.jobs || [];
      for (const j of rows) {
        const path = String(j.job_path || "");
        const id = String(j.id_icims || j.id || path);
        if (seen.has(id)) continue;
        seen.add(id);
        const url = path.startsWith("http") ? path : `https://www.amazon.jobs${path}`;
        out.push(
          job({
            sourceId: source.id,
            sourceName: source.name,
            externalId: id,
            title: String(j.title || ""),
            company: "Amazon",
            location: String(j.normalized_location || j.location || ""),
            url,
            applyUrl: url,
            description: `${j.description || ""} ${j.basic_qualifications || ""} ${j.preferred_qualifications || ""}`,
            postedAt: j.posted_date ? new Date(String(j.posted_date)).toISOString() : null,
          }),
        );
      }
      if (rows.length < 100) break;
    }
  }
  return out;
}

async function fetchArbeitnow(source: SourceConfig): Promise<RawJob[]> {
  const out: RawJob[] = [];
  for (let page = 1; page <= 18; page++) {
    const data = await fetchJson<{ data?: Array<Record<string, unknown>>; links?: { next?: string | null } }>(
      `https://www.arbeitnow.com/api/job-board-api?page=${page}`,
    );
    for (const j of data.data || []) {
      const url = String(j.url || "");
      if (/linkedin\.com/i.test(url)) continue;
      out.push(
        job({
          sourceId: source.id,
          sourceName: String(j.company_name || source.name),
          externalId: String(j.slug || url),
          title: String(j.title || ""),
          company: String(j.company_name || source.name),
          location: String(j.location || ""),
          url,
          applyUrl: url,
          description: String(j.description || ""),
          postedAt: j.created_at ? new Date(Number(j.created_at) * 1000).toISOString() : null,
        }),
      );
    }
    if (!data.links?.next) break;
  }
  return out;
}

export async function fetchManualUrl(url: string): Promise<RawJob> {
  const safe = safeHttpUrl(url);
  if (!safe.startsWith("https://")) {
    throw new Error("Paste a full https employer URL.");
  }
  url = safe;
  if (/linkedin\.com/i.test(url)) {
    throw new Error("LinkedIn URLs are not fetched. Paste an employer application URL instead.");
  }
  const greenhouse = url.match(/greenhouse\.io\/([^/]+)\/jobs\/(\d+)/i);
  if (greenhouse) {
    const data = await fetchJson<Record<string, unknown>>(
      `https://boards-api.greenhouse.io/v1/boards/${greenhouse[1]}/jobs/${greenhouse[2]}`,
    );
    return job({
      sourceId: "manual",
      sourceName: greenhouse[1],
      externalId: greenhouse[2],
      title: String(data.title || "Manual job"),
      company: greenhouse[1],
      location: String((data.location as { name?: string } | undefined)?.name || ""),
      url,
      applyUrl: url,
      description: String(data.content || ""),
      postedAt: (data.updated_at as string) || null,
    });
  }
  return job({
    sourceId: "manual",
    sourceName: "Manual",
    externalId: url,
    title: "Manually added job",
    company: "Unknown employer",
    location: "",
    url,
    applyUrl: url,
    description: "",
    postedAt: new Date().toISOString(),
  });
}
