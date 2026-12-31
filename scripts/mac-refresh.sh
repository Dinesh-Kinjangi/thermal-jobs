#!/bin/zsh
# Refresh job feeds, build, and publish to the gh-pages branch (runs from launchd every 3h).
export PATH="/opt/homebrew/opt/node@20/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
set -e
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run -s refresh
npm run -s build
touch out/.nojekyll
mv out/_next out/assets_next
node -e 'const fs=require("fs"),path=require("path");function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else if(/\.(html|js|css|txt)$/.test(f.name))fs.writeFileSync(p,fs.readFileSync(p,"utf8").replaceAll("/_next/","/assets_next/"))}}walk("out")'
cd out
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="Dinesh-Kinjangi" -c user.email="Dinesh-Kinjangi@users.noreply.github.com" commit -qm "Refresh $(date -u +%Y-%m-%dT%H:%MZ)"
git push -q -f https://github.com/Dinesh-Kinjangi/thermal-jobs.git gh-pages

# Also publish to https://flowagents.dev/thermal-jobs/
SITE_TMP=$(mktemp -d)
trap 'rm -rf "$SITE_TMP"' EXIT
git clone -q --depth 1 -b gh-pages https://github.com/Dinesh-Kinjangi/drkinjangi.github.io.git "$SITE_TMP"
touch "$SITE_TMP/.nojekyll"
rm -rf "$SITE_TMP/thermal-jobs"
mkdir -p "$SITE_TMP/thermal-jobs"
cp -R . "$SITE_TMP/thermal-jobs/"
rm -rf "$SITE_TMP/thermal-jobs/.git"
cd "$SITE_TMP"
git add -A .nojekyll thermal-jobs
if ! git diff --cached --quiet; then
  git -c user.name="Dinesh-Kinjangi" -c user.email="Dinesh-Kinjangi@users.noreply.github.com" commit -qm "Update thermal-jobs $(date -u +%Y-%m-%dT%H:%MZ)"
  git push -q origin gh-pages
fi

echo "Published $(date)"
