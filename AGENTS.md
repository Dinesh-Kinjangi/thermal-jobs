# AGENTS.md: instructions for AI coding agents

You are working on **Thermal Jobs Radar**, a static web app that finds newly posted thermal / mechanical engineering jobs in the **US, Europe and Canada** and helps one engineer apply among the first 30–50 applicants. Read this whole file before changing anything.

## 1. Mission and success criteria

The user is a thermal engineer (PhD-level CFD and turbulence background, industry experience in liquid cooling, cold plates, immersion cooling, test and correlation, DFM and NPI). The app exists to:

1. **Surface every qualifying role as early as possible.** Postings under 24–72 hours old are the most valuable. Roles older than about 5 days are low value and go to the Older tab.
2. **Rank roles that match a full-scope thermal engineer:** design + test/validation + manufacturing/DFM/NPI first, then design + analysis, then simulation-only roles.
3. **Make work authorization visible and safe.** Visa tiers:
   - **A**: the posting explicitly offers sponsorship / relocation with visa support.
   - **B**: the employer has a verified sponsorship record (US H-1B data, UK and NL sponsor registers, Canada LMIA) or is cap-exempt (universities, affiliated nonprofits, nonprofit or government research labs).
   - **C**: unknown.
   - **D**: refuses sponsorship, requires citizenship/clearance/existing work authorization, or is export-control restricted. **Hide D**, and never promote it.
4. **Favor stable employers** (established companies in growing fields). Early-stage startups rank lower but are not hidden.
5. **Experience:** include roles asking up to about 8 years and mark 5+ as a stretch. Exclude 10+ year, principal/director-only roles unless clearly a fit.
6. **Locations:** every US state, every European country, Canada, and remote. No location is excluded by preference.

A change is successful only if `npm test` and `npm run build` pass, `npm run refresh` still reports roughly the same number of working sources (around 108 of 121 at last check) or more, and the live page loads its data under the `/thermal-jobs` base path.

## 2. Hard rules (never break)

- **Never auto-apply, submit forms, send emails or contact recruiters.** The app only lists jobs and prepares material. The human applies.
- **Public repo, public site.** Never commit or bundle personal data: name, email, phone, address, resume text, immigration status or dates, salary history, application notes. All personal data stays in browser `localStorage`. `src/data/profile.ts` must stay an empty template.
- **No secrets** in the repo, in `.env*` files or in the bundle. No API keys are needed. If a source needs a key, don't add it.
- **Don't scrape LinkedIn, Indeed, Glassdoor** or any site whose terms forbid it. Use official public job-board APIs and feeds (Greenhouse, Lever, Ashby, Workday CXS, SuccessFactors, etc.).
- **Be polite to sources.** Keep the pacing, concurrency limits and backoff in `src/lib/http.ts`. Never remove retries or raise concurrency to beat HTTP 429.
- **Keep it static.** No server, database or API routes. Output is `next build` with `output: "export"` and `basePath: "/thermal-jobs"`. All runtime asset and data URLs must respect `NEXT_PUBLIC_BASE_PATH`.
- **Only fetch safe URLs.** New source hosts must pass `src/lib/safe-url.ts` checks (https, public hosts, allow-listed patterns).
- **Keep it lean.** The owner wants small, efficient changes. Don't add frameworks, heavy dependencies, analytics or trackers.

## 3. Architecture

```
src/data/sources.json ──► scripts/refresh-static.ts
                              │  fetchSource()       (src/lib/adapters.ts, src/lib/http.ts)
                              │  filter + score      (src/lib/filter.ts)
                              │  regions             (src/lib/regions.ts)
                              │  visa tier           (src/lib/sponsors.ts + src/data/*sponsors*/*employers*.json)
                              │  stability           (src/lib/stability.ts + src/data/employer-stability.json)
                              │  buildSnapshot()     (src/lib/snapshot.ts; keeps firstSeenAt from previous jobs.json)
                              ▼
                       public/data/jobs.json  (gitignored, generated)
                              ▼
                       next build ──► out/ ──► scripts/mac-refresh.sh force-pushes out/ to branch gh-pages
                              ▼
                       GitHub Pages: https://dinesh-kinjangi.github.io/thermal-jobs/
```

- **UI:** `src/app/page.tsx` (client component). It loads `${NEXT_PUBLIC_BASE_PATH}/data/jobs.json` and stores tracking, profile, settings, dates and milestones in localStorage.
- **Snapshot:** `StaticSnapshot` in `src/lib/snapshot.ts`, with `jobs: CachedJob[]` where each job has `firstSeenAt`/`lastSeenAt`, plus source health and a refresh time. `firstSeenAt` drives the age badges, so **always preserve it across runs**. `loadPrevious()` reads local `public/data/jobs.json` first, then the live site's copy.
- **Scheduling:** macOS LaunchAgent `dev.flowagents.thermaljobs` runs `scripts/mac-refresh.sh` every 10800 s. There is **no GitHub Actions workflow**, because the owner's GitHub CLI token lacks the `workflow` scope. Don't add `.github/workflows/*` unless the owner asks and has granted that scope.
- **Branches:** `main` holds source. `gh-pages` holds build output only and is force-pushed each run. Don't commit build output to `main`.

## 4. Common tasks: how to do them

### Add a company or feed
1. Find its public ATS endpoint, such as `boards-api.greenhouse.io/v1/boards/<token>/jobs`, `api.lever.co/v0/postings/<company>`, `api.ashbyhq.com/posting-api/job-board/<org>`, or Workday `https://<tenant>.wdN.myworkdayjobs.com/wday/cxs/<tenant>/<site>/jobs`.
2. Add an entry to `src/data/sources.json` matching the `SourceConfig` type in `src/lib/types.ts`, with the right `kind` and a region hint.
3. Run `npm run refresh` and confirm a log line `ok <kind>:<id> <count>`. Run `node scripts/verify-sources.mjs` for a quick health check.
4. If the employer is a known sponsor or a stable company, update the matching file in `src/data/`, and cite the source in a comment or README note.

### Add a new ATS type
Add the kind to `SourceKind` in `types.ts`, implement it in `adapters.ts` (return `RawJob[]` with absolute apply URLs and ISO `postedAt` when available), add host validation in `safe-url.ts`, and add a unit test.

### Tune relevance
Edit `DEFAULT_INCLUDE` / `DEFAULT_EXCLUDE`, `roleScope()` and `scoreJob()` in `src/lib/filter.ts`. Add tests in `tests/filter.test.ts` for each new rule, with at least one should-include and one should-exclude title or description.

### Change visa logic
Edit `sponsorshipFor()` in `src/lib/sponsors.ts`. Phrases like "unable to sponsor", "must be authorized to work without sponsorship", "US citizen", "security clearance", "ITAR/EAR export control" force tier D. Explicit "visa sponsorship available" or "relocation and visa support" gives tier A. Keep the evidence string, because the UI shows why a tier was chosen.

### UI changes
Keep everything in `page.tsx` unless it grows past maintainability. Keep keyboard-friendly batch apply, the age badges and the visa-safe toggle. Test with `npm run dev` and then a full `npm run build`. Check that links include the base path.

### Publish
Run `./scripts/mac-refresh.sh` from the repo root. Check https://dinesh-kinjangi.github.io/thermal-jobs/ and `/thermal-jobs/data/jobs.json` (HTTP 200). If Pages doesn't update, trigger a build: `gh api -X POST repos/Dinesh-Kinjangi/thermal-jobs/pages/builds`.

## 5. Verification checklist (run before you finish)

```bash
npm test
npm run build
npm run refresh                  # watch for failures beyond the known Workday 429s
grep -rIl -i -E "@gmail|phone|resume text" src public || true   # make sure no personal data leaked
```

Report back with: what changed, the test and build results, source health (ok/failed counts), and job counts per region in the 5-day queue.

## 6. Known issues and context

- Workday tenants for NVIDIA, ASML, Airbus, Equinix, Alfa Laval, Rolls-Royce, ABB, Hitachi, nVent, Philips, Ecolab/CoolIT, AMD, RTX and Ciena often return HTTP 429. Don't hammer them. Spacing requests out or retrying on later runs is fine.
- The site updates only while the Mac is awake. A future option (owner approval needed) is a GitHub Actions cron, which needs `gh auth refresh -s workflow`.
- A separate assistant also sends daily digests (Europe in the morning, US/Canada in the afternoon, US Eastern time). This app is the browsable, always-current view.

## 7. Style

TypeScript strict, small pure functions in `src/lib`, no new runtime dependencies without a strong reason, comments only where logic isn't obvious, and commit messages that are short and imperative.
