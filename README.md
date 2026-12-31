# Thermal Jobs Radar

A static job radar for **thermal / mechanical engineering roles** (liquid cooling, cold plates, thermal design, test & validation, DFM/NPI) across the **US, Europe and Canada**. It helps you apply early, ideally within the first 24–72 hours of a posting.

**Live site:** https://dinesh-kinjangi.github.io/thermal-jobs/

## How it works

```
company job boards (Greenhouse, Lever, Ashby, Workday, SuccessFactors, ...)
        │  scripts/refresh-static.ts   (fetch, filter, score, classify)
        ▼
public/data/jobs.json  ──►  next build (static export, basePath /thermal-jobs)  ──►  out/
        │
        ▼  scripts/mac-refresh.sh  (force-push out/ to gh-pages)
GitHub Pages (branch gh-pages)  ──►  browser UI (all personal data stays in localStorage)
```

- **Refresh schedule:** a macOS LaunchAgent (`~/Library/LaunchAgents/dev.flowagents.thermaljobs.plist`) runs `scripts/mac-refresh.sh` every 3 hours while the Mac is awake. Log: `/tmp/thermal-jobs-refresh.log`.
- **No server, no database.** The site is plain static files plus one JSON snapshot.
- **Privacy:** the repo and site are public. Resume/profile, tracking status, dates and notes live only in the browser's localStorage. Never commit personal data.

## Features

- Separate **US / Europe / Canada** views, plus a 5-day "apply now" queue and an Older tab.
- **Visa tiers:** A = posting states sponsorship, B = verified sponsor record or cap-exempt employer, C = unknown, D = refuses sponsorship or needs existing authorization (hidden).
- **Role scope** ranking: full-scope roles (design + test/validation + manufacturing) rank above simulation-only roles.
- **Stability tags** (large established / mid-size / funded growth / early-stage) from `src/data/employer-stability.json`.
- Age badges (`<24h`), location and stability filters, batch apply, an application tracker, and an application kit built from your locally pasted profile.

## Commands

```bash
npm ci                       # install (Node 20)
npm run refresh              # fetch all sources -> public/data/jobs.json
npm run dev                  # local dev server
npm run build                # static export -> out/
npm test                     # unit tests (filter, safe-url)
./scripts/mac-refresh.sh     # refresh + build + publish to gh-pages
node scripts/verify-sources.mjs   # check which sources respond
```

Manage the schedule:

```bash
launchctl unload ~/Library/LaunchAgents/dev.flowagents.thermaljobs.plist   # pause
launchctl load -w ~/Library/LaunchAgents/dev.flowagents.thermaljobs.plist  # resume
launchctl start dev.flowagents.thermaljobs                                 # run now
```

## Project layout

| Path | Purpose |
|---|---|
| `src/app/page.tsx` | The whole UI (views, filters, tracker, settings, kit) |
| `src/lib/adapters.ts` | One fetcher per job-board type (`fetchSource`) |
| `src/lib/filter.ts` | Include/exclude keywords, role scope, scoring |
| `src/lib/sponsors.ts` | Visa tier classification |
| `src/lib/stability.ts` | Employer stability tags and boosts |
| `src/lib/regions.ts` | Location parsing, US states, European countries, Canada |
| `src/lib/snapshot.ts` | Builds the snapshot and keeps `firstSeenAt` across runs |
| `src/lib/http.ts` | Fetch with pacing, retries and backoff |
| `src/lib/safe-url.ts` | URL/host allow-listing for sources |
| `src/data/sources.json` | **The list of companies/feeds to scan** |
| `src/data/*-employers.json`, `*-sponsors.json` | Sponsor registers (US H-1B, UK, NL, Canada LMIA) |
| `scripts/refresh-static.ts` | Refresh entry point |
| `scripts/mac-refresh.sh` | Refresh + build + publish |

## Adding a company

Add an entry to `src/data/sources.json` with a supported `kind` (`greenhouse`, `lever`, `ashby`, `smartrecruiters`, `workable`, `recruitee`, `teamtailor`, `personio`, `workday`, `successfactors`, `jobs2web`, `amazon`, `arbeitnow`), run `npm run refresh`, and check the log for `ok <kind>:<id> <count>`.

## Known limits

- Some Workday tenants (e.g. NVIDIA, ASML, Airbus, ABB, AMD, RTX) often return HTTP 429. They are retried next run.
- The site only updates while the Mac is awake and online.
- LinkedIn/Indeed are intentionally not scraped.

See **AGENTS.md** for full instructions for AI coding agents.
