import fs from "node:fs";
import path from "node:path";
import { hideReasons } from "./filter";
import { normalizeCompany } from "./text";
import type { RawJob, Region, SponsorshipSignal, VisaTier } from "./types";

type H1BIndex = {
  source: string;
  sourceUrl: string;
  note: string;
  retrievedVia: string;
  employers: Record<string, [string, number, number]>;
};
type NamedIndex = {
  source: string;
  sourceUrl: string;
  asOf: string;
  employers: Record<string, [string, string]>;
};
type LmiaIndex = {
  source: string;
  sourceUrl: string;
  asOf: string;
  note: string;
  employers: Record<string, [string, number, number, string[]]>;
};

let h1b: H1BIndex | null = null;
let uk: NamedIndex | null = null;
let nl: NamedIndex | null = null;
let ca: LmiaIndex | null = null;

function dataFile(file: string): string {
  const candidates = [
    path.join(process.cwd(), "src/data", file),
    path.join(process.cwd(), "data", file),
    path.join("/var/task/src/data", file),
  ];
  for (const full of candidates) {
    if (fs.existsSync(full)) return full;
  }
  return candidates[0];
}

function loadJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(dataFile(file), "utf8")) as T;
}

function indexes() {
  if (!h1b) h1b = loadJson<H1BIndex>("h1b-employers.json");
  if (!uk) uk = loadJson<NamedIndex>("uk-sponsors.json");
  if (!nl) nl = loadJson<NamedIndex>("nl-sponsors.json");
  if (!ca) ca = loadJson<LmiaIndex>("ca-lmia-employers.json");
  return { h1b, uk, nl, ca };
}

const ALIASES: Record<string, string[]> = {
  "lucid motors": ["lucid group", "lucid"],
  spacex: ["space exploration technologies", "spacex"],
  cerebras: ["cerebras systems", "cerebras"],
  openai: ["openai", "openai opco"],
  amazon: ["amazon com services", "amazon web services", "amazon development center"],
  nvidia: ["nvidia"],
  asml: ["asml", "asml netherlands", "asml holding"],
  nxp: ["nxp", "nxp semiconductors", "nxp usa"],
  bosch: ["robert bosch", "bosch"],
  bombardier: ["bombardier", "bombardier aviation"],
  ecolab: ["ecolab"],
  celestica: ["celestica"],
  amd: ["advanced micro devices", "amd"],
  nokia: ["nokia"],
  "rocket lab": ["rocket lab"],
  anduril: ["anduril industries", "anduril"],
};

const CAP_EXEMPT = [
  {
    re: /\b(university|college|institute of technology|national laboratory|national lab)\b/i,
    label: "institution of higher education or national laboratory",
  },
];

function lookup<T>(index: Record<string, T>, company: string): T | null {
  const key = normalizeCompany(company);
  const candidates = [key, ...(ALIASES[key] || [])];
  for (const candidate of candidates) {
    if (index[candidate]) return index[candidate];
  }
  if (key.length >= 5) {
    let best: { key: string; value: T } | null = null;
    for (const [empKey, value] of Object.entries(index)) {
      if (empKey === key || empKey.startsWith(`${key} `) || key.startsWith(`${empKey} `)) {
        if (!best || empKey.length < best.key.length) best = { key: empKey, value };
      }
    }
    if (best) return best.value;
  }
  return null;
}

function signal(tier: VisaTier, kind: SponsorshipSignal["kind"], label: string, detail: string, sourceUrl?: string): SponsorshipSignal {
  return { tier, kind, label, detail, sourceUrl };
}

export function sponsorshipFor(job: RawJob, regions: Region[]): SponsorshipSignal {
  const text = `${job.title}\n${job.description}`;
  const hidden = hideReasons(job);
  if (hidden.some((reason) => /sponsor|right to work|citizen|permanent residence|authorized/i.test(reason))) {
    return signal("d", "unlikely", "Visa tier D: posting rules sponsorship out", hidden.join("; "));
  }
  if (/\b(visa sponsorship (?:is )?available|will sponsor|sponsorship available|we sponsor|h-1b sponsorship|skilled worker sponsorship|visa support|relocation (?:and|&) visa|immigration support)\b/i.test(text)) {
    return signal("a", "stated", "Visa tier A: sponsorship or visa support stated", "The posting says the employer sponsors visas or offers relocation with visa support.");
  }

  const { h1b, uk, nl, ca } = indexes();
  if (regions.includes("us")) {
    if (CAP_EXEMPT.some((c) => c.re.test(job.company))) {
      return signal(
        "b",
        "cap-exempt",
        "Visa tier B: possible cap-exempt employer",
        "USCIS treats institutions of higher education, nonprofit research organizations, and government research organizations as H-1B cap-exempt. Confirm the specific employer.",
        "https://www.uscis.gov/working-in-the-united-states/h-1b-specialty-occupations",
      );
    }
    const hit = lookup(h1b.employers, job.company);
    if (hit && hit[1] >= 10) {
      return signal(
        "b",
        "history",
        "Visa tier B: H-1B filing history",
        `${hit[0]} has ${hit[1]} certified LCA filings in the bundled DOL extract, including ${hit[2]} in FY2025–FY2026 Q3. An LCA is not a visa approval.`,
        h1b.sourceUrl,
      );
    }
  }

  if (regions.includes("europe")) {
    const loc = job.location.toLowerCase();
    if (/(united kingdom|\buk\b|england|scotland|wales|london|reading|cambridge|oxford|bristol|manchester)/.test(loc)) {
      const hit = lookup(uk.employers, job.company);
      if (hit) {
        return signal(
          "b",
          "history",
          "Visa tier B: UK Skilled Worker sponsor",
          `${hit[0]} appears on the UK Register of licensed sponsors (${uk.asOf}). A licence does not guarantee this role will be sponsored.`,
          uk.sourceUrl,
        );
      }
    }
    if (/(netherlands|holland|amsterdam|eindhoven|delft|rotterdam|utrecht)/.test(loc)) {
      const hit = lookup(nl.employers, job.company);
      if (hit) {
        return signal(
          "b",
          "history",
          "Visa tier B: Dutch IND recognised sponsor",
          `${hit[0]} appears on the IND public register of recognised sponsors (${nl.asOf}). Recognition does not guarantee this role will be sponsored.`,
          nl.sourceUrl,
        );
      }
    }
  }

  if (regions.includes("canada")) {
    const hit = lookup(ca.employers, job.company);
    if (hit && hit[2] >= 2) {
      return signal(
        "b",
        "history",
        "Visa tier B: positive LMIA record",
        `${hit[0]} appears on the official positive LMIA employers list for ${ca.asOf}, with ${hit[1]} approved LMIAs and ${hit[2]} approved positions. A positive LMIA is not a work permit.`,
        ca.sourceUrl,
      );
    }
  }

  return signal(
    "c",
    "unknown",
    "Visa tier C: sponsorship unknown",
    "The posting does not state sponsorship, and no strong matching public sponsor record was found for this employer.",
  );
}

export function sponsorSources() {
  const { h1b, uk, nl, ca } = indexes();
  return {
    h1b: { source: h1b.source, sourceUrl: h1b.sourceUrl, note: h1b.note, retrievedVia: h1b.retrievedVia },
    uk: { source: uk.source, sourceUrl: uk.sourceUrl, asOf: uk.asOf },
    nl: { source: nl.source, sourceUrl: nl.sourceUrl, asOf: nl.asOf },
    ca: { source: ca.source, sourceUrl: ca.sourceUrl, asOf: ca.asOf, note: ca.note },
  };
}
