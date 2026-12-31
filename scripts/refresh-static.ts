import fs from "node:fs";
import path from "node:path";
import { buildSnapshot, type CachedJob, type StaticSnapshot } from "../src/lib/snapshot";

const PREVIOUS_URL = "https://dinesh-kinjangi.github.io/thermal-jobs/data/jobs.json";

async function loadPrevious(): Promise<CachedJob[]> {
  const local = path.join(process.cwd(), "public", "data", "jobs.json");
  try {
    const d = JSON.parse(fs.readFileSync(local, "utf8")) as StaticSnapshot;
    if (Array.isArray(d.jobs) && d.jobs.length) return d.jobs;
  } catch {}
  try {
    const res = await fetch(PREVIOUS_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as StaticSnapshot;
    return Array.isArray(data.jobs) ? data.jobs : [];
  } catch {
    return [];
  }
}

async function main() {
  const previous = await loadPrevious();
  console.error(`Previous jobs loaded: ${previous.length}`);
  const snapshot = await buildSnapshot(previous);
  const dir = path.join(process.cwd(), "public", "data");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "jobs.json");
  fs.writeFileSync(file, JSON.stringify(snapshot));
  const counts = Object.fromEntries(
    Object.entries(snapshot.regions).map(([region, jobs]) => [
      region,
      {
        queue: jobs.filter((job) => !job.hidden && !job.excluded).length,
        hidden: jobs.filter((job) => !job.excluded && job.hidden).length,
        excluded: jobs.filter((job) => job.excluded).length,
      },
    ]),
  );
  console.log(JSON.stringify({ file, lastRefreshAt: snapshot.lastRefreshAt, previous: previous.length, kept: snapshot.jobs.length, counts, sourcesOk: snapshot.health.filter((h) => h.ok).length, sourcesTotal: snapshot.health.length }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
