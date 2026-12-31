export function stripHtml(input: string): string {
  const decoded = input
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeCompany(name: string): string {
  const stop = new Set([
    "inc",
    "llc",
    "ltd",
    "limited",
    "corp",
    "corporation",
    "co",
    "company",
    "plc",
    "gmbh",
    "bv",
    "nv",
    "sa",
    "ag",
    "the",
    "usa",
    "us",
  ]);
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((part) => part && !stop.has(part))
    .join(" ");
}

export function hoursSince(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, (now - t) / 36e5);
}

export function ageLabel(iso: string | null | undefined, now = Date.now()): string {
  const hours = hoursSince(iso, now);
  if (hours == null) return "age unknown";
  if (hours < 1) return "under 1 hour";
  if (hours < 24) return `${Math.floor(hours)} hours`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

export function isUnderDay(iso: string | null | undefined, now = Date.now()): boolean {
  const hours = hoursSince(iso, now);
  return hours != null && hours < 24;
}

export function isRecentPosting(
  postedAt: string | null | undefined,
  firstSeenAt: string | null | undefined,
  maxAgeDays: number,
  now = Date.now(),
): boolean {
  const windowMs = Math.max(1, maxAgeDays) * 86400000;
  const stamp = Date.parse(postedAt || firstSeenAt || "");
  if (!Number.isFinite(stamp)) return true;
  return now - stamp <= windowMs;
}

export function jobId(sourceId: string, externalId: string): string {
  return `${sourceId}:${externalId}`;
}
