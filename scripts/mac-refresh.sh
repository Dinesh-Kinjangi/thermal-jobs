#!/bin/zsh
# Refresh job feeds, build, and publish to the gh-pages branch (runs from launchd every 3h).
export PATH="/opt/homebrew/opt/node@20/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
set -e
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run -s refresh
npm run -s build
touch out/.nojekyll
cd out
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="Dinesh-Kinjangi" -c user.email="Dinesh-Kinjangi@users.noreply.github.com" commit -qm "Refresh $(date -u +%Y-%m-%dT%H:%MZ)"
git push -q -f https://github.com/Dinesh-Kinjangi/thermal-jobs.git gh-pages
echo "Published $(date)"
