#!/usr/bin/env bash
# Share the local dev servers (`pnpm tunnel:all`): the user app on your ngrok
# domain, the admin panel on a Cloudflare quick tunnel (a free ngrok account
# has only one domain). Each app proxies the API and photos itself, so these
# two tunnels are all that's needed. Ctrl-C stops both.
set -euo pipefail
LOG=$(mktemp -d)
trap 'kill $(jobs -p) 2>/dev/null; rm -rf "$LOG"' EXIT INT TERM

ngrok http 3100 --log "$LOG/ngrok.log" >/dev/null &
cloudflared tunnel --no-autoupdate --url http://localhost:3101 >"$LOG/cf.log" 2>&1 &

web=""; admin=""
for _ in $(seq 1 60); do
  [ -z "$web" ] && web=$(curl -s localhost:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4 || true)
  [ -z "$admin" ] && admin=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG/cf.log" | head -1 || true)
  [ -n "$web" ] && [ -n "$admin" ] && break
  sleep 0.5
done

echo
echo "  User app:    ${web:-not started (is ngrok logged in? see $LOG/ngrok.log)}"
echo "  Admin panel: ${admin:-not started (see $LOG/cf.log)}"
echo
echo "  ngrok shows a 'Visit Site' page once per browser. Admin login codes go to Mailpit (http://localhost:8025)."
echo "  Ctrl-C stops both tunnels."
wait
