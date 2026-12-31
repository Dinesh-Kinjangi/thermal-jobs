import type { Profile, RawJob } from "./types";

export function buildKit(job: RawJob, profile: Profile): { bullets: string[]; note: string } {
  const text = `${job.title} ${job.description}`.toLowerCase();
  const ranked = profile.bullets
    .map((b) => ({
      text: b.text,
      score: b.tags.reduce((n, tag) => n + (text.includes(tag) ? 2 : 0), 0) + (text.includes("thermal") && b.tags.includes("thermal") ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const bullets = ranked.slice(0, 4).map((b) => b.text);
  const focus = job.title.replace(/\s+/g, " ").trim();
  const note = [
    `I am applying for the ${focus} role at ${job.company}.`,
    profile.summary,
    `The work I would bring is end-to-end electronics cooling: ${bullets[0]}`,
    "I am open to relocation in the United States, Europe, or Canada.",
  ].join(" ");
  return { bullets, note };
}
