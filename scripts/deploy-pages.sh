#!/usr/bin/env bash
# Builds and publishes dist/ to the gh-pages branch (served by GitHub Pages).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
REMOTE="$(git remote get-url origin)"
TMP="$(mktemp -d)"
cp -r dist/. "$TMP"
touch "$TMP/.nojekyll"
cd "$TMP"
git init -q -b gh-pages
git config user.name "$(git -C "$OLDPWD" config user.name)"
git config user.email "$(git -C "$OLDPWD" config user.email)"
git add -A
git commit -qm "Deploy $(git -C "$OLDPWD" rev-parse --short HEAD)"
git push -qf "$REMOTE" gh-pages
echo "Deployed → https://r0hit-yadav.github.io/Clone-Hackathon-2026/"
