import test from "node:test";
import assert from "node:assert/strict";
import { exclusionReasons, hideReasons, matchesInclude, scoreJob, DEFAULT_EXCLUDE, DEFAULT_INCLUDE } from "../src/lib/filter";
import { classifyRegions, isBoston } from "../src/lib/regions";
import { buildKit } from "../src/lib/kit";
import { sponsorshipFor } from "../src/lib/sponsors";
import { stabilityBoost, stabilityFor } from "../src/lib/stability";
import type { Profile } from "../src/lib/types";

const TEST_PROFILE: Profile = {
  headline: "Thermal engineer",
  location: "",
  summary: "Thermal design and test experience.",
  bullets: [
    { id: "1", text: "Designed cold plates and liquid cooling loops.", tags: ["cold plate", "liquid cooling", "thermal"] },
    { id: "2", text: "Ran lab validation for heat sinks.", tags: ["testing", "heat sink"] },
    { id: "3", text: "Supported manufacturing and NPI.", tags: ["npi", "manufacturing"] },
  ],
};
import type { RawJob } from "../src/lib/types";

function job(partial: Partial<RawJob>): RawJob {
  return {
    sourceId: "test",
    sourceName: "Test",
    externalId: "1",
    title: "Thermal Engineer",
    company: "Example",
    location: "Boston, MA",
    url: "https://example.com/job",
    applyUrl: "https://example.com/job",
    description: "Liquid cooling and CFD for electronics.",
    postedAt: "2026-12-29T00:00:00.000Z",
    ...partial,
  };
}

test("matches thermal titles and skips unrelated software roles", () => {
  assert.equal(matchesInclude(job({ title: "Senior Thermal Engineer" }), DEFAULT_INCLUDE), true);
  assert.equal(matchesInclude(job({ title: "Staff Software Engineer", description: "Build APIs." }), DEFAULT_INCLUDE), false);
  assert.equal(matchesInclude(job({ title: "Lunar Engineer", description: "Vast builds space stations with thermal control systems." }), DEFAULT_INCLUDE), false);
  assert.equal(matchesInclude(job({ title: "Senior Mechanical Engineer", description: "Own thermal design and liquid cooling for GPU racks." }), DEFAULT_INCLUDE), true);
  assert.equal(matchesInclude(job({ title: "Mechanical Engineer", description: "Design sheet metal enclosures and collaborate with thermal teams." }), DEFAULT_INCLUDE), false);
  assert.equal(matchesInclude(job({ title: "HVAC Engineer", description: "Building services and office HVAC." }), DEFAULT_INCLUDE), false);
});

test("excludes internships, managers, and ATS, and keeps junior roles visible", () => {
  assert.ok(exclusionReasons(job({ title: "Thermal Intern" }), DEFAULT_EXCLUDE).length);
  assert.ok(exclusionReasons(job({ title: "Thermal Engineering Manager" }), DEFAULT_EXCLUDE).length);
  assert.ok(exclusionReasons(job({ company: "Advanced Thermal Solutions" }), DEFAULT_EXCLUDE).length);
  assert.equal(exclusionReasons(job({ title: "Junior Thermal Engineer" }), DEFAULT_EXCLUDE).length, 0);
});

test("hides sponsorship, ITAR, and required language, but not a language plus", () => {
  assert.ok(hideReasons(job({ description: "We are unable to sponsor visas." })).length);
  assert.ok(hideReasons(job({ description: "Must be a U.S. person under ITAR." })).length);
  assert.ok(hideReasons(job({ description: "Fluent German required." })).length);
  assert.equal(hideReasons(job({ description: "German is a plus." })).length, 0);
  assert.ok(hideReasons(job({ description: "Must already be authorized to work in Canada." })).length);
});

test("classifies US, Europe, Canada, and Boston locations", () => {
  assert.deepEqual(classifyRegions("Austin, TX", "us"), ["us"]);
  assert.deepEqual(classifyRegions("Amsterdam, Netherlands", "europe"), ["europe"]);
  assert.deepEqual(classifyRegions("Newmarket, ON, CA", "canada"), ["canada"]);
  assert.deepEqual(classifyRegions("San Jose, CA", "us"), ["us"]);
  assert.equal(isBoston("Norwood, MA"), true);
  assert.equal(isBoston("Madrid, Spain"), false);
  assert.deepEqual(classifyRegions("Bangalore, India", "us"), []);
  assert.deepEqual(classifyRegions("Changsha, cn", "both"), []);
  assert.deepEqual(classifyRegions("North Reading, Massachusetts, USA", "us"), ["us"]);
  assert.deepEqual(classifyRegions("Reading, UK", "europe"), ["europe"]);
});

test("full-scope thermal roles outrank simulation-only roles", () => {
  const full = scoreJob(job({
    title: "Senior Thermal Engineer",
    description: "Design cold plates, run lab validation, and support manufacturing NPI for liquid cooling.",
  }));
  const sim = scoreJob(job({
    title: "CFD Simulation Engineer",
    description: "Run CFD simulation and thermal analysis only.",
  }));
  assert.ok(full.score > sim.score);
  assert.ok(sim.tags.includes("simulation-only"));
});

test("visa tiers and stability tags stay sourced or unknown", () => {
  const stated = sponsorshipFor(job({ description: "Visa sponsorship is available for this role." }), ["us"]);
  assert.equal(stated.tier, "a");
  const nvidia = stabilityFor("NVIDIA");
  assert.equal(nvidia.tag, "large-established");
  assert.ok(nvidia.sourceUrl);
  const unknown = stabilityFor("Unlisted Thermal Shop");
  assert.equal(unknown.tag, "unknown");
  const established = stabilityBoost(nvidia);
  const early = stabilityBoost({ tag: "early-stage", label: "Early-stage startup", field: "", evidence: "test" });
  assert.ok(established.points > early.points);
});

test("application kit uses only profile facts", () => {
  const kit = buildKit(job({ title: "Liquid Cooling Engineer", company: "CoreWeave" }), TEST_PROFILE);
  assert.ok(kit.bullets.length >= 3);
  assert.match(kit.note, /CoreWeave/);
  assert.doesNotMatch(kit.note, /@/);
});
