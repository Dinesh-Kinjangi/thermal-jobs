"use client";

import { useEffect, useMemo, useState } from "react";
import { EMPTY_PROFILE } from "@/data/profile";
import { defaultSettings, exclusionReasons, hideReasons, matchesInclude } from "@/lib/filter";
import { buildKit } from "@/lib/kit";
import { ageLabel, isRecentPosting } from "@/lib/text";
import type { StaticSnapshot } from "@/lib/snapshot";
import type {
  JobStatus,
  Milestone,
  Profile,
  Region,
  ScoredJob,
  Settings,
  SourceHealth,
  StabilityTag,
  TrackingRecord,
} from "@/lib/types";

type View = "us" | "europe" | "canada" | "batch" | "older" | "hidden" | "tracker" | "timeline" | "sources" | "settings";

type JobsResponse = {
  queue: ScoredJob[];
  older: ScoredJob[];
  hidden: ScoredJob[];
  excluded: ScoredJob[];
  health: SourceHealth[];
  lastRefreshAt: string | null;
  refreshing: boolean;
  persistence: string;
  visaTierCounts: Record<string, number>;
  stabilityCounts: Record<string, number>;
  hiddenReasonCounts: Record<string, number>;
  counts: { queue: number; older: number; unfilteredQueue: number; hidden: number; excluded: number; sourcesOk: number; sourcesTotal: number };
};

const STATUSES: JobStatus[] = ["new", "saved", "applied", "interviewing", "offer", "rejected", "skipped"];
const PAGE_SIZE = 20;
const STABILITY_OPTIONS: Array<[StabilityTag | "all", string]> = [
  ["all", "All stability tags"],
  ["large-established", "Large established"],
  ["established-mid-size", "Established mid-size"],
  ["funded-growth", "Funded growth-stage"],
  ["early-stage", "Early-stage startup"],
  ["unknown", "Stability unknown"],
];
const STORE = {
  tracking: "tjr.tracking",
  profile: "tjr.profile",
  settings: "tjr.settings",
  endDate: "tjr.endDate",
  milestones: "tjr.milestones",
  lastReviewAt: "tjr.lastReviewAt",
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function daysUntil(date: string): number {
  const end = Date.parse(`${date}T00:00:00`);
  return Math.ceil((end - Date.now()) / 86400000);
}

function regionLabel(region: Region): string {
  if (region === "europe") return "Europe";
  if (region === "canada") return "Canada";
  return "US";
}

export default function HomePage() {
  const [view, setView] = useState<View>("us");
  const [region, setRegion] = useState<Region>("us");
  const [data, setData] = useState<JobsResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState<Record<string, TrackingRecord>>({});
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [settings, setSettings] = useState<Settings>(defaultSettings());
  const [endDate, setEndDate] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [snapshot, setSnapshot] = useState<StaticSnapshot | null>(null);
  const [onboardText, setOnboardText] = useState("");
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [lastReviewAt, setLastReviewAt] = useState<string | null>(null);
  const [kit, setKit] = useState<{ id: string; bullets: string[]; note: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [country, setCountry] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [thermalOnly, setThermalOnly] = useState(true);
  const [stabilityFilter, setStabilityFilter] = useState<StabilityTag | "all">("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setTracking(loadJson(STORE.tracking, {}));
    const storedProfile = loadJson<Profile | null>(STORE.profile, null);
    setProfile(storedProfile?.summary || storedProfile?.bullets?.length ? storedProfile : EMPTY_PROFILE);
    setNeedsOnboarding(!(storedProfile?.summary || storedProfile?.bullets?.length));
    setSettings({ ...defaultSettings(), ...loadJson(STORE.settings, defaultSettings()) });
    setEndDate(localStorage.getItem(STORE.endDate) || "");
    setMilestones(loadJson(STORE.milestones, []));
    setLastReviewAt(localStorage.getItem(STORE.lastReviewAt));
    setReady(true);
  }, []);

  async function refreshAll() {
    setBusy(true);
    setError("");
    try {
      await loadJobs(region);
      setProgress("Loaded the latest published job data");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function loadJobs(nextRegion: Region) {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/data/jobs.json`, { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load jobs");
    const snap = (await res.json()) as StaticSnapshot;
    setSnapshot(snap);
    const json = viewFor(snap, nextRegion, settings, lastReviewAt);
    setData(json);
    setProgress("");
    return json;
  }

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setPage(0);
    const apply = (snap: StaticSnapshot) => {
      if (!cancelled) setData(viewFor(snap, region, settings, lastReviewAt));
    };
    if (snapshot) apply(snapshot);
    else {
      setData(null);
      loadJobs(region).catch((err) => {
        if (!cancelled) setError(String(err));
      });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, region, lastReviewAt, settings, snapshot]);

  function saveTracking(next: Record<string, TrackingRecord>) {
    setTracking(next);
    localStorage.setItem(STORE.tracking, JSON.stringify(next));
  }

  function setStatus(job: ScoredJob, status: JobStatus) {
    const next = {
      ...tracking,
      [job.id]: { status, notes: tracking[job.id]?.notes || "", updatedAt: new Date().toISOString() },
    };
    saveTracking(next);
  }

  function setNotes(job: ScoredJob, notes: string) {
    const next = {
      ...tracking,
      [job.id]: { status: tracking[job.id]?.status || "new", notes, updatedAt: new Date().toISOString() },
    };
    saveTracking(next);
  }

  const queue = useMemo(() => {
    const jobs = view === "older" ? data?.older || [] : data?.queue || [];
    return jobs.filter((job) => {
      const status = tracking[job.id]?.status || "new";
      if (status === "applied" || status === "skipped") return false;
      if (country !== "all" && job.country !== country) return false;
      if (stateFilter !== "all" && job.state !== stateFilter) return false;
      if (remoteOnly && !job.remote) return false;
      if (thermalOnly && job.tags.includes("Adjacent mechanical")) return false;
      if (stabilityFilter !== "all" && job.stability.tag !== stabilityFilter) return false;
      return true;
    });
  }, [data, tracking, country, stateFilter, remoteOnly, thermalOnly, stabilityFilter, view]);

  const countries = useMemo(() => {
    return [...new Set((data?.queue || []).map((job) => job.country).filter(Boolean))].sort();
  }, [data]);
  const states = useMemo(() => {
    return [...new Set((data?.queue || []).map((job) => job.state).filter(Boolean))].sort();
  }, [data]);

  const pageCount = Math.max(1, Math.ceil(queue.length / PAGE_SIZE));
  const pageJobs = queue.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const tracked = useMemo(() => {
    const all = [...(data?.queue || []), ...(data?.hidden || []), ...(data?.excluded || [])];
    const byId = new Map(all.map((j) => [j.id, j]));
    return Object.entries(tracking)
      .map(([id, rec]) => ({ job: byId.get(id), rec, id }))
      .filter((row) => row.rec.status !== "new");
  }, [data, tracking]);

  const appliedToday = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return Object.values(tracking).filter((rec) => rec.status === "applied" && Date.parse(rec.updatedAt) >= start.getTime()).length;
  }, [tracking]);
  const appliedWeek = useMemo(() => {
    const start = Date.now() - 7 * 86400000;
    return Object.values(tracking).filter((rec) => rec.status === "applied" && Date.parse(rec.updatedAt) >= start).length;
  }, [tracking]);

  async function openKit(job: ScoredJob) {
    const kit = buildKit(job, profile.bullets.length ? profile : EMPTY_PROFILE);
    setKit({ id: job.id, bullets: kit.bullets, note: kit.note });
  }

  async function openNext() {
    const job = queue[0];
    if (!job) return;
    if (/^https?:\/\//i.test(job.applyUrl)) window.open(job.applyUrl, "_blank", "noopener,noreferrer");
    await openKit(job);
  }

  function exportCsv() {
    const rows = queue.filter((job) => selected[job.id]);
    const header = ["title", "company", "location", "url", "visaTier", "stability", "fit"];
    const lines = [header.join(",")].concat(
      rows.map((job) =>
        [job.title, job.company, job.location, job.applyUrl, job.visaTier, job.stability.label, String(job.score)]
          .map((value) => `"${value.replace(/"/g, '""')}"`)
          .join(","),
      ),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `thermal-jobs-${region}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function markReviewed() {
    const now = new Date().toISOString();
    localStorage.setItem(STORE.lastReviewAt, now);
    setLastReviewAt(now);
  }

  function openRegion(id: Region) {
    setView(id);
    setData(null);
    setRegion(id);
    setCountry("all");
    setStateFilter("all");
    setPage(0);
  }

  const endDays = endDate ? daysUntil(endDate) : null;
  const showQueue = view === "us" || view === "europe" || view === "canada" || view === "batch" || view === "older";

  return (
    <div className="app">
      <div className="top">
        <div className="brand">
          <h1>Thermal Jobs Radar</h1>
          <p>Daily US, Europe, and Canada review for thermal, liquid cooling, and data-center cooling roles.</p>
        </div>
        <div className="actions">
          <button onClick={() => refreshAll()} disabled={busy}>
            {busy ? "Loading…" : "Reload data"}
          </button>
          <button className="secondary" onClick={markReviewed}>
            Mark review done
          </button>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><b>{queue.length}</b><span>In today’s {regionLabel(region)} queue</span></div>
        <div className="stat"><b>{queue.filter((j) => j.isNew).length}</b><span>New since last review</span></div>
        <div className="stat"><b>{data?.counts.sourcesOk ?? 0}/{data?.counts.sourcesTotal ?? 0}</b><span>Sources healthy</span></div>
        <div className="stat"><b>{endDays ?? "—"}</b><span>Days until the date you set</span></div>
      </div>

      <div className="nav">
        {[
          ["us", "US"],
          ["europe", "Europe"],
          ["canada", "Canada"],
          ["batch", "Batch"],
          ["older", "Older"],
          ["hidden", "Hidden"],
          ["tracker", "Tracker"],
          ["timeline", "Timeline"],
          ["sources", "Sources"],
          ["settings", "Settings"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={view === id ? "active" : ""}
            onClick={() => {
              if (id === "us" || id === "europe" || id === "canada") openRegion(id);
              else if (id === "batch" || id === "older") setView(id);
              else setView(id as View);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {needsOnboarding ? (
        <section className="card" style={{ marginBottom: "1rem" }}>
          <h2>Add your profile once</h2>
          <p className="muted">Paste your resume or profile. It stays in this browser and is not published with the site.</p>
          <textarea value={onboardText} onChange={(e) => setOnboardText(e.target.value)} placeholder="Paste resume or profile text" />
          <button onClick={() => {
            const next = profileFromPaste(onboardText);
            setProfile(next);
            localStorage.setItem(STORE.profile, JSON.stringify(next));
            setNeedsOnboarding(false);
          }}>Save profile</button>
        </section>
      ) : null}
      {progress ? <p className="muted">{progress}</p> : null}
      {error ? <p className="fail">{error}</p> : null}
      {data?.lastRefreshAt ? <p className="muted">Last full refresh: {new Date(data.lastRefreshAt).toLocaleString()}</p> : null}

      {showQueue && (
        <section>
          {!data ? <div className="card">Loading {regionLabel(region)} openings…</div> : (
            <>
              <div className="filters">
                <label>Country
                  <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(0); }}>
                    <option value="all">All countries</option>
                    {countries.map((name) => <option key={name}>{name}</option>)}
                  </select>
                </label>
                <label>State or province
                  <select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setPage(0); }}>
                    <option value="all">All states</option>
                    {states.map((name) => <option key={name}>{name}</option>)}
                  </select>
                </label>
                <label>Stability
                  <select value={stabilityFilter} onChange={(e) => { setStabilityFilter(e.target.value as StabilityTag | "all"); setPage(0); }}>
                    {STABILITY_OPTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
                <label>Sort
                  <select
                    value={settings.sort}
                    onChange={(e) => {
                      const next = { ...settings, sort: e.target.value as Settings["sort"] };
                      setSettings(next);
                      localStorage.setItem(STORE.settings, JSON.stringify(next));
                    }}
                  >
                    <option value="visa">Visa, then newest</option>
                    <option value="newest">Newest first</option>
                  </select>
                </label>
              </div>
              <div className="actions" style={{ marginBottom: "0.75rem" }}>
                <label><input type="checkbox" checked={thermalOnly} onChange={(e) => { setThermalOnly(e.target.checked); setPage(0); }} /> Thermal roles only</label>
                <label><input type="checkbox" checked={remoteOnly} onChange={(e) => { setRemoteOnly(e.target.checked); setPage(0); }} /> Remote or hybrid only</label>
                <label>
                  <input
                    type="checkbox"
                    checked={settings.visaSafeOnly}
                    onChange={(e) => {
                      const next = { ...settings, visaSafeOnly: e.target.checked };
                      setSettings(next);
                      localStorage.setItem(STORE.settings, JSON.stringify(next));
                    }}
                  /> Visa-safe only
                </label>
              </div>
              <p className="muted">
                Visa tiers in this region: A {data.visaTierCounts.a || 0}, B {data.visaTierCounts.b || 0}, C {data.visaTierCounts.c || 0}.
                Stability: large {data.stabilityCounts["large-established"] || 0}, mid-size {data.stabilityCounts["established-mid-size"] || 0}, growth {data.stabilityCounts["funded-growth"] || 0}, early {data.stabilityCounts["early-stage"] || 0}, unknown {data.stabilityCounts.unknown || 0}.
                {" "}{data.counts.hidden} hidden and {data.counts.excluded} excluded.{" "}
                <button className="secondary" onClick={() => setView("hidden")}>Review hidden roles</button>
              </p>
              {Object.keys(data.hiddenReasonCounts || {}).length ? (
                <p className="muted">
                  Hidden reasons: {Object.entries(data.hiddenReasonCounts).map(([reason, count]) => `${reason} (${count})`).join("; ")}
                </p>
              ) : null}
              {view === "batch" ? (
                <div className="card">
                  <h2>Batch apply</h2>
                  <p>{queue.length} roles left in this filtered queue. Applied today: {appliedToday}. Applied this week: {appliedWeek}.</p>
                  <div className="actions">
                    <button onClick={() => openNext()} disabled={!queue.length}>Open next</button>
                    <button className="secondary" onClick={exportCsv}>Export selected CSV</button>
                  </div>
                </div>
              ) : null}
              {view === "older" ? <p className="muted">Postings first seen and posted more than {settings.maxAgeDays || 5} days ago.</p> : null}
              {queue.length === 0 ? <div className="card">No matching jobs in this queue yet. Refresh to pull live openings.</div> : null}
              <div className="pager">
                <button className="secondary" disabled={page === 0} onClick={() => setPage((n) => Math.max(0, n - 1))}>Previous</button>
                <span className="muted">Page {page + 1} of {pageCount}</span>
                <button className="secondary" disabled={page + 1 >= pageCount} onClick={() => setPage((n) => n + 1)}>Next</button>
              </div>
            </>
          )}
          {pageJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              tracking={tracking[job.id]}
              kit={kit?.id === job.id ? kit : null}
              selected={Boolean(selected[job.id])}
              batch={view === "batch"}
              onSelect={(checked) => setSelected((prev) => ({ ...prev, [job.id]: checked }))}
              onStatus={setStatus}
              onNotes={setNotes}
              onKit={openKit}
            />
          ))}
        </section>
      )}

      {view === "hidden" && (
        <section className="stack">
          <div className="card">
            <h2>Hidden or excluded</h2>
            <p className="muted">These matched the thermal search but were held back. Reasons are listed on each card.</p>
          </div>
          {[...(data?.hidden || []), ...(data?.excluded || [])].map((job) => (
            <article className="job" key={job.id}>
              <header>
                <div>
                  <h2>{job.title}</h2>
                  <div className="muted">{job.company} · {job.location || "Location not listed"}</div>
                </div>
                {/^https?:\/\//i.test(job.applyUrl) ? <a href={job.applyUrl} target="_blank" rel="noreferrer">Open</a> : null}
              </header>
              <div className="pills">
                {[...job.hideReasons, ...job.excludeReasons].map((reason) => (
                  <span className="pill warn" key={reason}>{reason}</span>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}

      {view === "tracker" && (
        <section className="stack">
          {tracked.length === 0 ? <div className="card">No saved applications yet.</div> : null}
          {tracked.map(({ job, rec, id }) => (
            <article className="job" key={id}>
              <h2>{job?.title || id}</h2>
              <div className="muted">{job ? `${job.company} · ${job.location}` : "Job is no longer in the current cache"}</div>
              <select value={rec.status} onChange={(e) => {
                if (job) setStatus(job, e.target.value as JobStatus);
              }}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <p>{rec.notes || "No notes"}</p>
            </article>
          ))}
        </section>
      )}

      {view === "timeline" && (
        <section className="stack">
          <div className="card">
            <h2>Timeline</h2>
            <p>Set the date yourself. It stays in this browser and is not published with the site.</p>
            <label>End date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                localStorage.setItem(STORE.endDate, e.target.value);
              }}
            />
            <p><b>{endDays ?? "—"}</b> days left</p>
            <div className="bar"><span style={{ width: `${endDays == null ? 4 : Math.max(4, Math.min(100, 100 - (endDays / 365) * 100))}%` }} /></div>
          </div>
          <div className="card timeline">
            <h2>Milestones</h2>
            {milestones.map((m, idx) => (
              <div className="row" key={m.id}>
                <input value={m.label} onChange={(e) => {
                  const next = milestones.map((row, i) => i === idx ? { ...row, label: e.target.value } : row);
                  setMilestones(next);
                  localStorage.setItem(STORE.milestones, JSON.stringify(next));
                }} />
                <input type="date" value={m.date} onChange={(e) => {
                  const next = milestones.map((row, i) => i === idx ? { ...row, date: e.target.value } : row);
                  setMilestones(next);
                  localStorage.setItem(STORE.milestones, JSON.stringify(next));
                }} />
              </div>
            ))}
            <button className="secondary" onClick={() => {
              const next = [...milestones, { id: String(Date.now()), label: "New milestone", date: endDate, note: "" }];
              setMilestones(next);
              localStorage.setItem(STORE.milestones, JSON.stringify(next));
            }}>Add milestone</button>
          </div>
        </section>
      )}

      {view === "sources" && (
        <section className="stack">
          <div className="card health">
            <h2>Source health</h2>
            {(data?.health || []).map((h) => (
              <div key={h.sourceId}>
                <span>{h.name} · {h.sourceId.split(":")[0]}</span>
                <span className={h.ok ? "ok" : "fail"}>{h.ok ? `${h.jobsFetched} jobs` : h.error}</span>
              </div>
            ))}
          </div>
          {(snapshot?.sourceFlags || []).length ? (
            <div className="card">
              <h2>Employers without a supported public feed</h2>
              {(snapshot?.sourceFlags || []).map((flag) => (
                <p key={flag.name}><b>{flag.name}.</b> {flag.reason}</p>
              ))}
            </div>
          ) : null}
        </section>
      )}

      {view === "settings" && (
        <section className="stack">
          <div className="card">
            <h2>Keywords</h2>
            <label>Include</label>
            <textarea value={settings.includeKeywords.join("\n")} onChange={(e) => setSettings({ ...settings, includeKeywords: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />
            <label>Exclude</label>
            <textarea value={settings.excludeKeywords.join("\n")} onChange={(e) => setSettings({ ...settings, excludeKeywords: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />
            <label><input type="checkbox" checked={settings.hideRulesEnabled} onChange={(e) => setSettings({ ...settings, hideRulesEnabled: e.target.checked })} /> Hide roles that rule this search out</label>
            <label>Daily queue age in days</label>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.maxAgeDays || 5}
              onChange={(e) => setSettings({ ...settings, maxAgeDays: Math.max(1, Number(e.target.value) || 5) })}
            />
            <button onClick={() => localStorage.setItem(STORE.settings, JSON.stringify(settings))}>Save settings</button>
          </div>
          <div className="card">
            <h2>Profile used for application kits</h2>
            <p className="muted">No name or contact details are stored. Kits use only these facts.</p>
            <input value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} />
            <textarea value={profile.summary} onChange={(e) => setProfile({ ...profile, summary: e.target.value })} />
            <button onClick={() => localStorage.setItem(STORE.profile, JSON.stringify(profile))}>Save profile</button>
          </div>
          <div className="card">
            <h2>Privacy</h2>
            <p>Profile, dates, milestones, notes, and application status stay in this browser. The published site contains public job listings only.</p>
          </div>
        </section>
      )}

      <div className="mobile-nav">
        {[
          ["us", "US"],
          ["europe", "EU"],
          ["canada", "CA"],
          ["batch", "Batch"],
          ["settings", "More"],
        ].map(([id, label]) => (
          <button key={id} className={view === id ? "active" : "secondary"} onClick={() => {
            if (id === "us" || id === "europe" || id === "canada") openRegion(id);
            else setView(id as View);
          }}>{label}</button>
        ))}
      </div>
    </div>
  );
}

function profileFromPaste(text: string): Profile {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return {
    headline: lines[0] || "",
    location: "",
    summary: lines.slice(0, 4).join(" "),
    bullets: lines.map((line, index) => ({
      id: String(index),
      text: line,
      tags: line.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3).slice(0, 8),
    })),
  };
}

function viewFor(snapshot: StaticSnapshot, region: Region, settings: Settings, lastReviewAt: string | null): JobsResponse {
  const jobs = (snapshot.regions[region] || [])
    .filter((job) => matchesInclude(job, settings.includeKeywords))
    .map((job) => {
      const hiddenReasons = settings.hideRulesEnabled ? hideReasons(job) : [];
      const excludedReasons = exclusionReasons(job, settings.excludeKeywords);
      return {
        ...job,
        ageLabel: ageLabel(job.postedAt || job.firstSeenAt),
        isNew: lastReviewAt ? Date.parse(job.firstSeenAt) > Date.parse(lastReviewAt) : Date.parse(job.firstSeenAt) > Date.now() - 36 * 36e5,
        hidden: hiddenReasons.length > 0,
        hideReasons: hiddenReasons,
        excluded: excludedReasons.length > 0,
        excludeReasons: excludedReasons,
      };
    });
  const sorted = [...jobs].sort((a, b) => {
    const ta = Date.parse(a.postedAt || a.firstSeenAt);
    const tb = Date.parse(b.postedAt || b.firstSeenAt);
    if (settings.sort === "newest") return tb - ta || b.score - a.score;
    if (a.visaTier !== b.visaTier) return a.visaTier.localeCompare(b.visaTier);
    if (tb !== ta) return tb - ta;
    return b.score - a.score;
  });
  const visible = sorted.filter((job) => !job.excluded && !job.hidden);
  const recent = visible.filter((job) => isRecentPosting(job.postedAt, job.firstSeenAt, settings.maxAgeDays || 5));
  const older = visible.filter((job) => !isRecentPosting(job.postedAt, job.firstSeenAt, settings.maxAgeDays || 5));
  const visaSafe = (rows: typeof recent) => (settings.visaSafeOnly ? rows.filter((job) => job.visaTier === "a" || job.visaTier === "b") : rows);
  const queue = visaSafe(recent);
  const olderQueue = visaSafe(older);
  const hidden = sorted.filter((job) => !job.excluded && job.hidden);
  const excluded = sorted.filter((job) => job.excluded);
  const countBy = (values: string[]) => values.reduce<Record<string, number>>((acc, value) => ({ ...acc, [value]: (acc[value] || 0) + 1 }), {});
  return {
    queue,
    older: olderQueue,
    hidden,
    excluded,
    health: snapshot.health,
    lastRefreshAt: snapshot.lastRefreshAt,
    refreshing: false,
    persistence: "static",
    visaTierCounts: countBy(recent.map((job) => job.visaTier)),
    stabilityCounts: countBy(recent.map((job) => job.stability.tag)),
    hiddenReasonCounts: countBy(hidden.flatMap((job) => job.hideReasons)),
    counts: {
      queue: queue.length,
      older: olderQueue.length,
      unfilteredQueue: recent.length,
      hidden: hidden.length,
      excluded: excluded.length,
      sourcesOk: snapshot.health.filter((h) => h.ok).length,
      sourcesTotal: snapshot.health.length,
    },
  };
}

function underDay(job: ScoredJob): boolean {
  const stamp = Date.parse(job.postedAt || job.firstSeenAt);
  return Number.isFinite(stamp) && Date.now() - stamp < 86400000;
}

function JobCard({
  job,
  tracking,
  kit,
  selected,
  batch,
  onSelect,
  onStatus,
  onNotes,
  onKit,
}: {
  job: ScoredJob;
  tracking?: TrackingRecord;
  kit: { bullets: string[]; note: string } | null;
  selected: boolean;
  batch: boolean;
  onSelect: (checked: boolean) => void;
  onStatus: (job: ScoredJob, status: JobStatus) => void;
  onNotes: (job: ScoredJob, notes: string) => void;
  onKit: (job: ScoredJob) => void;
}) {
  return (
    <article className="job">
      <header>
        <div>
          <h2>{job.title}</h2>
          <div className="muted">{job.company} · {job.location || "Location not listed"} · {job.sourceName}</div>
        </div>
        <div className="fit">Fit {job.score}</div>
      </header>
      <div className="pills">
        {batch ? <label><input type="checkbox" checked={selected} onChange={(e) => onSelect(e.target.checked)} /> Select</label> : null}
        {job.isNew ? <span className="pill new">New</span> : null}
        {underDay(job) ? <span className="pill new">&lt;24h</span> : null}
        <span className="pill">{job.ageLabel}</span>
        <span className={`pill ${job.visaTier === "c" ? "warn" : "good"}`}>{job.sponsorship.label}</span>
        <span className="pill">{job.stability.label}</span>
        {job.scope.design ? <span className="pill">Design</span> : null}
        {job.scope.test ? <span className="pill">Test / validation</span> : null}
        {job.scope.manufacturing ? <span className="pill">Manufacturing / NPI</span> : null}
        {job.scope.analysis ? <span className="pill">Analysis</span> : null}
        {job.tags.map((tag) => <span className="pill warn" key={tag}>{tag}</span>)}
      </div>
      <p className="muted">{job.reasons.join(" · ")}</p>
      <p className="muted">{job.sponsorship.detail} {job.sponsorship.sourceUrl ? <a href={job.sponsorship.sourceUrl} target="_blank" rel="noreferrer">Visa source</a> : null}</p>
      <p className="muted">{job.stability.evidence} {job.stability.sourceUrl ? <a href={job.stability.sourceUrl} target="_blank" rel="noreferrer">Stability source</a> : null}</p>
      <div className="actions">
        {/^https?:\/\//i.test(job.applyUrl) ? <a className="btn" href={job.applyUrl} target="_blank" rel="noreferrer">Apply on employer site</a> : null}
        {/^https?:\/\//i.test(job.applyUrl) ? <button className="secondary" onClick={() => navigator.clipboard?.writeText(job.applyUrl)}>Copy URL</button> : null}
        <button className="secondary" onClick={() => onKit(job)}>Application kit</button>
        {batch ? <button className="secondary" onClick={() => onStatus(job, "applied")}>Applied</button> : null}
        {batch ? <button className="secondary" onClick={() => onStatus(job, "skipped")}>Skip</button> : null}
        <select value={tracking?.status || "new"} onChange={(e) => onStatus(job, e.target.value as JobStatus)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <textarea placeholder="Notes" value={tracking?.notes || ""} onChange={(e) => onNotes(job, e.target.value)} />
      {kit ? (
        <div className="kit">
          <b>Relevant bullets</b>
          {"\n"}
          {kit.bullets.map((b) => `• ${b}`).join("\n")}
          {"\n\n"}
          <b>Note</b>
          {"\n"}
          {kit.note}
        </div>
      ) : null}
    </article>
  );
}
