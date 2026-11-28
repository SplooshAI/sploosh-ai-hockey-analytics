#!/usr/bin/env bash
#
# Saves the settings that let the feedback form send email through Postmark to .env.deploy,
# which `npm run deploy:sync` copies to the VM. Copy the Postmark Server API token first.
#
# Usage:
#   npm run deploy:feedback -- from@your-verified-domain [to@address]
#
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

ENV_FILE=".env.deploy"
[ -f "$ENV_FILE" ] || { echo "No $ENV_FILE — copy .env.deploy.example first." >&2; exit 1; }
from="${1:-}"
to="${2:-$from}"
[[ "$from" == *@*.* && "$to" == *@*.* ]] || { echo "Give the sender address, and optionally where feedback should arrive." >&2; exit 1; }

token="$(pbpaste | tr -d '[:space:]')"
if ! [[ "$token" =~ ^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$ ]]; then
  echo "The clipboard does not hold a Postmark Server API token. Nothing was changed." >&2
  exit 1
fi

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
grep -vE '^(HOCKEY_POSTMARK_TOKEN|HOCKEY_FEEDBACK_FROM|HOCKEY_FEEDBACK_TO)=' "$ENV_FILE" > "$tmp" || true
printf 'HOCKEY_POSTMARK_TOKEN=%s\nHOCKEY_FEEDBACK_FROM=%s\nHOCKEY_FEEDBACK_TO=%s\n' "$token" "$from" "$to" >> "$tmp"
cat "$tmp" > "$ENV_FILE"
chmod 600 "$ENV_FILE"
echo "Saved the feedback email settings to $ENV_FILE (token not shown). Now run: npm run deploy:sync"
