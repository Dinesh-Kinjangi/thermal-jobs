# Thermal Jobs Radar

Static daily review of thermal, liquid-cooling, and data-center cooling jobs in the US, Europe, and Canada. The site is published at https://jobs.flowagents.dev.

## GitHub setup

1. Create a public repository named `thermal-jobs` under `Dinesh-Kinjangi` and push this folder to `main`.
2. In the repository, open Settings, then Pages. Set the source to **GitHub Actions**.
3. Under Pages, set the custom domain to `jobs.flowagents.dev` and enable HTTPS after DNS is in place.
4. At the DNS host for `flowagents.dev`, add a CNAME record for `jobs` pointing to `Dinesh-Kinjangi.github.io`.
5. Run the **Refresh and deploy** workflow once from the Actions tab. After that it also runs every 3 hours and on each push to `main`.

The workflow installs with `npm ci`, runs the refresh script, builds the static site, and deploys `out/`. It does not commit job data back to the repository.

## Local check

```bash
npm ci
npm run refresh
npm run build
npx --yes serve out
```

Open the printed local URL. The home page reads `/data/jobs.json`.

## What the site does

- US, Europe, and Canada queues. The daily queue keeps postings from the last 5 days; that window is editable in Settings. Older postings are on the Older tab.
- Default order is visa tier, then newest, then fit. Cards show age and a `<24h` badge.
- Stability tags, location filters, batch apply, tracker, and application kits.
- Profile text, dates, milestones, notes, and tracking stay in the browser. The published files contain public job listings only.

## Refresh script

`npm run refresh` fetches the public employer feeds with the existing pacing and retry rules, classifies the roles, and writes `public/data/jobs.json`. It first tries `https://jobs.flowagents.dev/data/jobs.json` so first-seen times carry forward. If that file is not published yet, first-seen times start empty.
