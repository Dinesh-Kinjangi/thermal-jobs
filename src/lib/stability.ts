import table from "../data/employer-stability.json";
import { normalizeCompany } from "./text";
import type { StabilitySignal, StabilityTag } from "./types";

type Entry = {
  tag: StabilityTag;
  field: string;
  source: string;
  evidence: string;
};

const LABELS: Record<StabilityTag, string> = {
  "large-established": "Large established",
  "established-mid-size": "Established mid-size",
  "funded-growth": "Funded growth-stage",
  "early-stage": "Early-stage startup",
  unknown: "Stability unknown",
};

const GROWING_FIELDS = new Set([
  "AI and data center cooling",
  "semiconductors",
  "power electronics and energy",
  "EV and batteries",
  "aerospace",
]);

const ALIASES: Record<string, string> = {
  lucid: "lucid motors",
  "lucid group": "lucid motors",
  "rocket lab usa": "rocket lab",
  "archer": "archer aviation",
  "planet labs": "planet",
  "amazon web services": "amazon",
  "nebius group": "nebius",
  asm: "asm international",
  "western digital": "western digital",
  "nxp semiconductors": "nxp",
  "bmw group": "bmw",
  "volvo": "volvo group",
  "rolls royce": "rolls royce",
  "rtx": "rtx pratt and whitney",
  "pratt and whitney": "rtx pratt and whitney",
  ecolab: "ecolab coolit",
  coolit: "ecolab coolit",
  "robert bosch": "bosch",
  "space exploration technologies": "spacex",
  "cerebras systems": "cerebras",
  "anduril industries": "anduril",
  relativity: "relativity space",
  "advanced micro devices": "amd",
};

const employers = table.employers as Record<string, Entry>;

function lookup(name: string): Entry | null {
  const key = normalizeCompany(name);
  if (!key) return null;
  const alias = ALIASES[key];
  if (employers[key]) return employers[key];
  if (alias && employers[alias]) return employers[alias];
  if (key.length < 4) return null;
  let best: { key: string; entry: Entry } | null = null;
  for (const [empKey, entry] of Object.entries(employers)) {
    if (key === empKey || key.startsWith(`${empKey} `) || empKey.startsWith(`${key} `)) {
      if (!best || empKey.length > best.key.length) best = { key: empKey, entry };
    }
  }
  return best?.entry || null;
}

export function stabilityFor(company: string, sourceName?: string): StabilitySignal {
  const entry = lookup(company) || (sourceName ? lookup(sourceName) : null);
  if (!entry) {
    return {
      tag: "unknown",
      label: LABELS.unknown,
      field: "",
      evidence: "No curated public listing, size, or funding source was recorded for this employer.",
    };
  }
  return {
    tag: entry.tag,
    label: LABELS[entry.tag],
    field: entry.field,
    evidence: entry.evidence,
    sourceUrl: entry.source,
  };
}

export function stabilityBoost(signal: StabilitySignal): { points: number; reasons: string[] } {
  const reasons: string[] = [];
  let points = 0;
  if (signal.tag === "large-established") {
    points += 10;
    reasons.push("Large established employer");
  } else if (signal.tag === "established-mid-size") {
    points += 6;
    reasons.push("Established mid-size employer");
  } else if (signal.tag === "funded-growth") {
    points += 2;
    reasons.push("Funded growth-stage employer");
  } else if (signal.tag === "early-stage") {
    points -= 6;
    reasons.push("Early-stage startup, ranked lower and still shown");
  }
  if (signal.field && GROWING_FIELDS.has(signal.field)) {
    points += 4;
    reasons.push(`Growing long-term field: ${signal.field}`);
  }
  return { points, reasons };
}

export function stabilityLabel(tag: StabilityTag): string {
  return LABELS[tag];
}
