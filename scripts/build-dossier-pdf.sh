#!/usr/bin/env bash
# Renders the dossier (index.html) to an A4 PDF using headless Chrome.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME_PATH:-$(command -v google-chrome || command -v chromium || command -v chromium-browser)}"
OUT="public/Round1-Dossier-Rohit-Yadav.pdf"
npm run build >/dev/null
npx vite preview --port 4180 --strictPort >/dev/null 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -sf http://localhost:4180/Clone-Hackathon-2026/ >/dev/null && break; sleep 0.3; done
"$CHROME" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 \
  --print-to-pdf="$OUT" http://localhost:4180/Clone-Hackathon-2026/ 2>/dev/null
echo "Wrote $OUT ($(du -h "$OUT" | cut -f1))"
