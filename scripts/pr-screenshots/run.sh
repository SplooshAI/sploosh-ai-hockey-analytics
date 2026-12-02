#!/usr/bin/env bash
#
# Builds the app at two git refs concurrently and captures only pages mapped
# to changed files in shots.json.
#
# Always builds from source and queries the live NHL API: never reuse an old
# build or a cached screenshot, because the point is to show what the code
# produces right now.
#
# Usage:
#   ./scripts/pr-screenshots/run.sh --base <ref> --head <ref> --out <dir>
#   e.g. ./scripts/pr-screenshots/run.sh --base origin/main --head HEAD --out screenshots
#
# Output: <dir>/before-<name>.png and <dir>/after-<name>.png for each shot.
#
set -euo pipefail

BASE="" HEAD_REF="" OUT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --base) BASE="$2"; shift 2 ;;
    --head) HEAD_REF="$2"; shift 2 ;;
    --out)  OUT="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
done
[ -n "$BASE" ] && [ -n "$HEAD_REF" ] && [ -n "$OUT" ] || { sed -n '2,/^set -euo/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//' >&2; exit 1; }

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HERE="$REPO/scripts/pr-screenshots"
APP_REL="apps/sploosh-ai-hockey-analytics"
OUT="$(mkdir -p "$OUT" && cd "$OUT" && pwd)"
WORK="$(mktemp -d)"
SERVER_PID=""

cleanup() {
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
  for w in "$WORK"/before "$WORK"/after; do
    [ -d "$w" ] && git -C "$REPO" worktree remove --force "$w" 2>/dev/null || true
  done
  rm -rf "$WORK"
}
trap cleanup EXIT

if [ ! -d "$HERE/node_modules/playwright" ]; then
  echo "==> Installing the capture tooling"
  ( cd "$HERE" && npm ci --no-audit --no-fund --silent && npx --no-install playwright install chromium >/dev/null )
fi

echo "==> Selecting screenshots for changed files"
CHANGED="$WORK/changed-files.txt"
git -C "$REPO" diff --name-only "$BASE...$HEAD_REF" > "$CHANGED"
SHOT_NAMES="$(node - "$HERE/shots.json" "$CHANGED" <<'NODE'
const fs = require('node:fs')
const { shots } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const files = fs.readFileSync(process.argv[3], 'utf8').trim().split('\n').filter(Boolean)
const matches = (pattern, file) => {
  const regex = new RegExp('^' + pattern.split('**').map((part) => part.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*') + '$')
  return regex.test(file)
}
const selected = new Set()
for (const file of files) {
  const hits = shots.flatMap((shot) => (shot.paths || []).filter((pattern) => matches(pattern, file)).map((pattern) => ({ shot, pattern })))
  if (!hits.length) continue
  const specificity = Math.max(...hits.map(({ pattern }) => pattern.replace(/[*]/g, '').length))
  for (const { shot, pattern } of hits) if (pattern.replace(/[*]/g, '').length === specificity) selected.add(shot.name)
}
if (!selected.size) {
  console.error('No screenshot mapping matches changed files. Add paths to scripts/pr-screenshots/shots.json.')
  process.exit(3)
}
console.log([...selected].join(','))
NODE
)"
echo "==> Selected: $SHOT_NAMES"
find "$OUT" -maxdepth 1 -type f \( -name 'before-*.png' -o -name 'after-*.png' \) -delete

build_ref() {
  local label="$1" ref="$2" port="$3"
  local tree="$WORK/$label"
  echo "==> [$label] $ref: building"
  git -C "$REPO" worktree add --detach "$tree" "$ref" >/dev/null
  local app="$tree/$APP_REL"
  ( cd "$app" && npm ci --no-audit --no-fund --silent && npm run build >"$WORK/$label-build.log" 2>&1 ) \
    || { echo "Build failed for $ref:" >&2; tail -30 "$WORK/$label-build.log" >&2; exit 1; }

}

echo "==> Building before and after concurrently"
build_ref before "$BASE" 3100 & BEFORE_BUILD_PID=$!
build_ref after "$HEAD_REF" 3101 & AFTER_BUILD_PID=$!
wait "$BEFORE_BUILD_PID"
wait "$AFTER_BUILD_PID"

capture_ref() {
  local label="$1" port="$2"
  local app="$WORK/$label/$APP_REL"
  echo "==> [$label] serving on :$port"
  ( cd "$app" && exec npx --no-install next start -p "$port" ) >"$WORK/$label-server.log" 2>&1 &
  SERVER_PID=$!
  # curl retries until the server answers
  curl -fsS -o /dev/null --retry 60 --retry-connrefused --retry-all-errors --retry-delay 1 "http://localhost:$port/" || { echo "Server did not start:" >&2; tail -20 "$WORK/$label-server.log" >&2; exit 1; }

  echo "==> [$label] capturing"
  SHOT_NAMES="$SHOT_NAMES" node "$HERE/capture.mjs" "http://localhost:$port" "$OUT" "$label"
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
  SERVER_PID=""
}

capture_ref before 3100 & BEFORE_CAPTURE_PID=$!
capture_ref after 3101 & AFTER_CAPTURE_PID=$!
wait "$BEFORE_CAPTURE_PID"
wait "$AFTER_CAPTURE_PID"

echo "==> Screenshots in $OUT"
for name in $(printf '%s' "$SHOT_NAMES" | tr ',' ' '); do
  ls -1 "$OUT"/before-"$name".png "$OUT"/after-"$name".png
done
