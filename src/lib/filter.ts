import type { RawJob, Settings } from "./types";

export const DEFAULT_INCLUDE = [
  "thermal",
  "liquid cooling",
  "liquid-cooling",
  "cold plate",
  "immersion cooling",
  "heat sink",
  "heatsink",
  "thermal-fluids",
  "thermal fluids",
  "heat transfer",
  "electronics cooling",
  "data center cooling",
  "datacenter cooling",
  "cfd",
  "conjugate heat",
  "two-phase",
  "vapor chamber",
  "vapour chamber",
  "heat pipe",
  "thermal management",
  "thermal simulation",
  "cooling engineer",
];

export const DEFAULT_EXCLUDE = [
  "intern",
  "internship",
  "co-op",
  "coop",
  "technician",
  "technologist",
  "manager",
  "director",
  "vice president",
  "head of",
  "mgr",
  " vp",
  "vp,",
  "assistant",
  "assistenz",
];

const HIDE_PATTERNS: { reason: string; re: RegExp }[] = [
  {
    reason: "Posting says the employer will not sponsor a work visa",
    re: /\b(no sponsorship|not sponsor|unable to sponsor|cannot sponsor|will not sponsor|without sponsorship|sponsorship is not available|immigration sponsorship is not available|we do not sponsor|does not sponsor)\b/i,
  },
  {
    reason: "US citizenship is required",
    re: /\b(u\.?s\.? citizenship required|must be a u\.?s\.? citizen|citizenship is required|only u\.?s\.? citizens)\b/i,
  },
  {
    reason: "US person, ITAR, or export-control restriction",
    re: /\b(itar|u\.?s\.? person|export[- ]control(?:led)?|ear99|usml)\b/i,
  },
  {
    reason: "Security clearance required",
    re: /\b(security clearance|ts\/sci|top secret|secret clearance|active clearance|dod clearance|reliability status|secret clearance)\b/i,
  },
  {
    reason: "Existing right to work is required",
    re: /\b(right to work|must already have (?:the )?right to work|existing work authorization|must be authorized to work|must already be authorized|eligible to work in the (?:uk|eu|united kingdom|netherlands|germany|canada)|legally authorized to work in canada|authorized to work in canada without|no visa sponsorship)\b/i,
  },
  {
    reason: "Canadian citizenship or permanent residence is required",
    re: /\b(canadian citizen(?:ship)?|permanent resident(?:ce)? required|must be a permanent resident|citizens? or permanent residents?)\b/i,
  },
];

const LANGUAGE_REQUIRED =
  /\b(fluent(?: in)? (?:german|french|dutch|spanish|italian|swedish|danish|norwegian|finnish|polish)|german(?: language)? required|must speak (?:german|french|dutch)|native (?:german|french|dutch)|verhandlungssicher(?:e)? deutsch|deutschkenntnisse|français courant|vloeiend nederlands)\b/i;
const LANGUAGE_SOFT = /\b(plus|nice to have|preferred|advantage|bonus|beneficial|welcome|asset|desirable|von vorteil|wünschenswert|ein plus|is a plus)\b/i;

const TITLE_THERMAL =
  /\b(thermal|liquid[- ]cooling|cold plates?|immersion cooling|heat sinks?|heatsinks?|thermal[- ]fluids?|heat transfer|electronics cooling|data ?cent(?:er|re) cooling|vapou?r chambers?|heat pipes?|thermal management|cooling engineer|thermal simulation|thermal systems?)\b/i;

const HVAC_ONLY = /\b(hvac|building services|facilities engineer|building services engineer)\b/i;

export function defaultSettings(): Settings {
  return {
    includeKeywords: [...DEFAULT_INCLUDE],
    excludeKeywords: [...DEFAULT_EXCLUDE],
    hideRulesEnabled: true,
    staleHours: 6,
    visaSafeOnly: false,
    sort: "visa",
    maxAgeDays: 5,
  };
}

function blob(job: RawJob): string {
  return `${job.title}\n${job.company}\n${job.location}\n${job.description}\n${job.employmentType || ""}`;
}

export function roleScope(job: RawJob): { design: boolean; test: boolean; manufacturing: boolean; analysis: boolean } {
  const text = blob(job).toLowerCase();
  return {
    design: /\b(design|cad|architect|cold plate|heat sink|liquid cooling loop|tim\b|thermal interface)\b/.test(text),
    test: /\b(test|testing|validation|lab|laboratory|characteri[sz]ation|qualification|instrument)\b/.test(text),
    manufacturing: /\b(manufactur|dfm|npi|production|assembly process|new product introduction)\b/.test(text),
    analysis: /\b(cfd|simulation|simulat|analysis|analytical|flotherm|icepak|modelling|modeling)\b/.test(text),
  };
}

export function matchesInclude(job: RawJob, keywords: string[]): boolean {
  const title = job.title.toLowerCase();
  const description = job.description.toLowerCase();
  const custom = keywords.map((k) => k.toLowerCase().trim()).filter(Boolean);

  if (/\b(software|firmware|recruit|sales|account executive|android|ios)\b/i.test(job.title) && !TITLE_THERMAL.test(job.title)) {
    return false;
  }
  if (HVAC_ONLY.test(job.title) && !/\b(data ?cent(?:er|re)|liquid cooling|electronics cooling|cold plate)\b/i.test(`${title} ${description}`)) {
    return false;
  }
  if (TITLE_THERMAL.test(job.title)) return true;
  if (/\bcfd\b/i.test(job.title) && /(thermal|heat|cooling|electronics)/i.test(`${title} ${description}`)) return true;
  if (/\b(fluids?|thermofluids?)\b/i.test(job.title) && /(thermal|heat transfer|cooling)/i.test(description)) return true;

  if (/\b(electrical|architect|solutions architect)\b/i.test(job.title) && !TITLE_THERMAL.test(job.title)) {
    return false;
  }
  const mechanicalTitle = /\b(mechanical|hardware|packaging|data ?cent(?:er|re)|cooling)\b/i.test(job.title);
  const thermalCore = /\b(liquid[- ]cooling|cold plates?|heat sinks?|heatsinks?|electronics cooling|immersion cooling|vapou?r chambers?|heat pipes?|thermal management|thermal design|conjugate heat|two-phase)\b/i.test(description);
  if (mechanicalTitle && thermalCore) return true;
  if (/\bdata ?cent(?:er|re).*(mechanical|cooling|facilit)/i.test(job.title) && /\b(cooling|liquid cooling)\b/.test(description)) {
    return true;
  }

  return custom.some((k) => title.includes(k));
}

export function exclusionReasons(job: RawJob, excludeKeywords: string[]): string[] {
  const title = ` ${job.title.toLowerCase()} `;
  const company = job.company.toLowerCase();
  const reasons: string[] = [];
  if (company.includes("advanced thermal solutions") || company === "ats" || company.startsWith("ats ")) {
    reasons.push("Current employer ATS is excluded");
  }
  for (const kw of excludeKeywords) {
    const k = kw.toLowerCase().trim();
    if (!k) continue;
    if (title.includes(` ${k} `) || title.includes(k)) {
      reasons.push(`Excluded by keyword: ${kw}`);
    }
  }
  const type = (job.employmentType || "").toLowerCase();
  if (/(intern)/.test(type)) {
    reasons.push(`Excluded employment type: ${job.employmentType}`);
  }
  return [...new Set(reasons)];
}

function languageRequired(text: string): boolean {
  const sentences = text.split(/(?<=[.!?\n])\s+/);
  return sentences.some((sentence) => LANGUAGE_REQUIRED.test(sentence) && !LANGUAGE_SOFT.test(sentence));
}

export function hideReasons(job: RawJob): string[] {
  const text = blob(job);
  const reasons = HIDE_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.reason);
  if (languageRequired(text)) reasons.push("A non-English European language is required");
  return reasons;
}

export function scoreJob(job: RawJob): { score: number; reasons: string[]; tags: string[] } {
  const title = job.title.toLowerCase();
  const text = blob(job).toLowerCase();
  const scope = roleScope(job);
  let score = 18;
  const reasons: string[] = [];
  const tags: string[] = [];

  const titleHits = [
    ["thermal", 22],
    ["liquid cooling", 16],
    ["cold plate", 14],
    ["cooling", 8],
    ["heat transfer", 8],
    ["cfd", 4],
  ] as const;
  for (const [kw, pts] of titleHits) {
    if (title.includes(kw)) {
      score += pts;
      reasons.push(`Title mentions ${kw}`);
    }
  }

  const scopeCount = [scope.design, scope.test, scope.manufacturing].filter(Boolean).length;
  if (scope.design) {
    score += 10;
    reasons.push("Posting covers thermal design");
  }
  if (scope.test) {
    score += 10;
    reasons.push("Posting covers testing or validation");
  }
  if (scope.manufacturing) {
    score += 10;
    reasons.push("Posting covers manufacturing, DFM, or NPI");
  }
  if (scopeCount === 3) {
    score += 12;
    reasons.push("Full-scope design, test, and manufacturing role");
  }
  if (/\b(cold plate|heat sink|heatsink|liquid cooling|tim\b|thermal interface|fan)\b/.test(text)) {
    score += 6;
    reasons.push("Owns cooling hardware");
  }

  const simulationOnly = scope.analysis && !scope.design && !scope.test && !scope.manufacturing;
  if (simulationOnly || (/\b(cfd|simulation)\b/.test(title) && scopeCount === 0)) {
    score -= 16;
    tags.push("simulation-only");
    reasons.push("Simulation or CFD only, ranked below hands-on thermal roles");
  } else if (scope.analysis) {
    score += 3;
    reasons.push("Posting includes thermal analysis");
  }

  if (/\b(staff|principal|distinguished|fellow)\b/.test(title)) {
    score -= 8;
    tags.push("Staff / Principal");
  }
  if (/\b(mechanical|hardware)\b/.test(title) && !TITLE_THERMAL.test(job.title)) {
    score -= 22;
    tags.push("Adjacent mechanical");
  }
  if (/\b([5-8])\+?\s*(?:\+|to|-)?\s*(?:years|yrs)\b/.test(text) || /\b(?:five|six|seven|eight)\+?\s+years\b/.test(text)) {
    score -= 3;
    tags.push("Asks 5-8 years");
  }
  if (/\b(junior|new grad|graduate|entry[- ]level|engineer i)\b/.test(title)) {
    score -= 8;
    tags.push("Junior");
  }
  if (/\b(senior|sr\.?)\b/.test(title)) {
    score += 4;
    reasons.push("Senior IC title");
  }
  if (/\b(phd|ph\.d|doctorate)\b/.test(text)) {
    score += 3;
    reasons.push("Posting mentions a PhD");
  }
  return { score: Math.max(1, Math.min(100, score)), reasons: reasons.slice(0, 8), tags };
}
