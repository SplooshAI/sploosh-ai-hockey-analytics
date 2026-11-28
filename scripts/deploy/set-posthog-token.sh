#!/usr/bin/env bash
#
# Reads the PostHog project token from the macOS clipboard and saves it to
# .env.deploy (for deploys from this machine) and to the HOCKEY_POSTHOG_TOKEN
# variable of the hockey-preview GitHub environment (for Deploy Preview).
# Copy it from the project's settings page first, see docs/deployment/analytics.md.
#
# Usage:
#   npm run deploy:posthog-token
#
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

ENV_FILE=".env.deploy"
[ -f "$ENV_FILE" ] || { echo "No $ENV_FILE — copy .env.deploy.example first." >&2; exit 1; }

token="$(pbpaste | tr -d '[:space:]')"
if ! [[ "$token" =~ ^phc_[A-Za-z0-9]{20,}$ ]]; then
  echo "The clipboard does not hold a PostHog project token (starts with phc_). Nothing was changed." >&2
  exit 1
fi

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
grep -v '^HOCKEY_POSTHOG_TOKEN=' "$ENV_FILE" > "$tmp" || true
printf 'HOCKEY_POSTHOG_TOKEN=%s\n' "$token" >> "$tmp"
cat "$tmp" > "$ENV_FILE"
chmod 600 "$ENV_FILE"
echo "Saved HOCKEY_POSTHOG_TOKEN to $ENV_FILE (${#token} characters, not shown)."

gh variable set HOCKEY_POSTHOG_TOKEN --env hockey-preview --body "$token"
