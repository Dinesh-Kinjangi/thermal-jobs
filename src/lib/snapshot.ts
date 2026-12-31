import defaultSources from "@/data/sources.json";
import sourceFlags from "@/data/source-flags.json";
import { fetchSource } from "./adapters";
import { defaultSettings, exclusionReasons, hideReasons, matchesInclude, roleScope, scoreJob } from "./filter";
import { classifyRegions, isBoston, parseLocation } from "./regions";
import { safeHttpUrl } from "./safe-url";
import { sponsorshipFor } from "./sponsors";
import { stabilityBoost, stabilityFor } from "./stability";
import { ageLabel, jobId, stripHtml } from "./text";
import type { RawJob, Region, ScoredJob, SourceConfig, SourceHealth, VisaTier } from "./types";

export type CachedJob = RawJob & { firstSeenAt: string; lastSeenAt: string };

export type StaticSnapshot = {
  lastRefreshAt: string | null;
  health: SourceHealth[];
  sourceFlags: { name: string; reason: string }[];
  jobs: CachedJob[];
  regions: Record<Region, ScoredJob[]>;
};

const TIER_RANK: Record<VisaTier, number> = { a: 0, b: 1, c: 2, d: 3 };
const SLOW = new Set(["workday", "successfactors", "jobs2web"]);

function keepCandidate(job: RawJob): boolean {
  const title = job.title.toLowerCase();
  const text = `${title} ${job.description.toLowerCase()}`;
  if (/\b(thermal|cooling|cfd|heat transfer|cold plate|heat sink|fluids?|thermofluids?|thermal management|thermal simulation)\b/.test(title)) {
    return true;
  }
  if (/\b(mechanical|hardware|packaging|data ?cent(?:er|re))\b/.test(title) && /\b(thermal|cooling|heat transfer|cfd|liquid cooling)\b/.test(text)) {
    return true;
  }
  return false;
}

async function mapPool<T, R>(items: T[], n: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

function scoreRegion(jobs: CachedJob[], region: Region, sources: SourceConfig[]): ScoredJob[] {
  const settings = defaultSettings();
  const scored: ScoredJob[] = [];
  for (const raw of jobs) {
    const source = sources.find((s) => s.id === raw.sourceId);
    const regions = classifyRegions(raw.location, source?.region || "both");
    if (!regions.includes(region)) continue;
    const normalized = {
      ...raw,
      description: stripHtml(raw.description || "").slice(0, 8000),
      url: safeHttpUrl(raw.url) || safeHttpUrl(raw.applyUrl),
      applyUrl: safeHttpUrl(raw.applyUrl) || safeHttpUrl(raw.url),
    };
    if (!normalized.url || !normalized.applyUrl) continue;
    if (!matchesInclude(normalized, settings.includeKeywords)) continue;
    const fit = scoreJob(normalized);
    const stability = stabilityFor(normalized.company, source?.name || normalized.sourceName);
    const boost = stabilityBoost(stability);
    const sponsorship = sponsorshipFor(normalized, regions);
    const hidden = hideReasons(normalized);
    const exclude = exclusionReasons(normalized, settings.excludeKeywords);
    const place = parseLocation(raw.location);
    scored.push({
      ...normalized,
      id: jobId(raw.sourceId, raw.externalId),
      regions,
      ageLabel: ageLabel(raw.postedAt || raw.firstSeenAt),
      isNew: Date.parse(raw.firstSeenAt) > Date.now() - 36 * 36e5,
      score: Math.max(1, Math.min(100, fit.score + boost.points)),
      reasons: [...fit.reasons, ...boost.reasons].slice(0, 10),
      hidden: hidden.length > 0,
      hideReasons: hidden,
      excluded: exclude.length > 0,
      excludeReasons: exclude,
      sponsorship,
      boston: isBoston(raw.location),
      tags: fit.tags,
      scope: roleScope(normalized),
      country: place.country,
      state: place.state,
      remote: place.remote,
      visaTier: sponsorship.tier,
      stability,
    });
  }
  scored.sort((a, b) => {
    if (TIER_RANK[a.visaTier] !== TIER_RANK[b.visaTier]) return TIER_RANK[a.visaTier] - TIER_RANK[b.visaTier];
    const ta = Date.parse(a.postedAt || a.firstSeenAt);
    const tb = Date.parse(b.postedAt || b.firstSeenAt);
    if (tb !== ta) return tb - ta;
    return b.score - a.score;
  });
  const seen = new Set<string>();
  return scored.filter((job) => {
    const key = `${job.company.toLowerCase()}|${job.title.trim().toLowerCase()}|${job.location.toLowerCase()}|${job.hidden}|${job.excluded}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function buildSnapshot(previous: CachedJob[]): Promise<StaticSnapshot> {
  const sources = (defaultSources as SourceConfig[]).filter((s) => s.enabled !== false);
  const previousById = new Map(previous.map((job) => [jobId(job.sourceId, job.externalId), job]));
  const previousBySource = new Map<string, CachedJob[]>();
  for (const job of previous) {
    const list = previousBySource.get(job.sourceId) || [];
    list.push(job);
    previousBySource.set(job.sourceId, list);
  }

  const now = new Date().toISOString();
  const kept: CachedJob[] = [];
  const health: SourceHealth[] = [];

  const fast = sources.filter((s) => !SLOW.has(s.kind));
  const slow = sources.filter((s) => SLOW.has(s.kind));

  async function pull(source: SourceConfig) {
    try {
      const jobs = await fetchSource(source);
      console.error(`ok ${source.id} ${jobs.length}`);
      return { source, jobs, error: null as string | null };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      console.error(`fail ${source.id} ${error}`);
      return { source, jobs: [] as RawJob[], error };
    }
  }

  const results = [...(await mapPool(fast, 4, pull))];
  for (const source of slow) results.push(await pull(source));

  for (const result of results) {
    health.push({
      sourceId: result.source.id,
      name: result.source.name,
      ok: !result.error,
      jobsFetched: result.jobs.length,
      matched: 0,
      error: result.error || undefined,
      checkedAt: now,
    });
    const incoming = result.error ? previousBySource.get(result.source.id) || [] : result.jobs;
    for (const raw of incoming) {
      const compact = {
        ...raw,
        description: stripHtml(raw.description || "").slice(0, 20000),
        url: safeHttpUrl(raw.url) || safeHttpUrl(raw.applyUrl),
        applyUrl: safeHttpUrl(raw.applyUrl) || safeHttpUrl(raw.url),
      };
      if (!compact.url || !compact.applyUrl || !keepCandidate(compact)) continue;
      const id = jobId(compact.sourceId, compact.externalId);
      const prev = previousById.get(id);
      kept.push({
        ...compact,
        firstSeenAt: prev?.firstSeenAt || ("firstSeenAt" in raw ? String((raw as CachedJob).firstSeenAt) : now),
        lastSeenAt: now,
      });
    }
  }

  const regions = {
    us: scoreRegion(kept, "us", sources),
    europe: scoreRegion(kept, "europe", sources),
    canada: scoreRegion(kept, "canada", sources),
  };
  for (const row of health) {
    row.matched = (["us", "europe", "canada"] as Region[]).reduce(
      (n, region) => n + regions[region].filter((job) => job.sourceId === row.sourceId).length,
      0,
    );
  }

  return {
    lastRefreshAt: now,
    health,
    sourceFlags: sourceFlags as { name: string; reason: string }[],
    jobs: kept.map((job) => ({ ...job, description: "" })),
    regions,
  };
}
