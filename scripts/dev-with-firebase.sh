#!/usr/bin/env bash
# Start Firebase emulators + Next.js dev server (requires .env.local with emulator vars).
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ ! -f .env.local ]]; then
  echo "Creating .env.local from scripts/env.emulator.local…"
  cp scripts/env.emulator.local .env.local
fi

TMUX_CONF="${TMUX_CONF:-/exec-daemon/tmux.portal.conf}"
SESSION="langspace-firebase"

if ! command -v firebase >/dev/null 2>&1; then
  echo "Installing firebase-tools…"
  npm install
fi

if tmux -f "$TMUX_CONF" has-session -t "=$SESSION" 2>/dev/null; then
  echo "Session $SESSION already running."
  echo "  Emulators UI: http://localhost:4000"
  echo "  App:          http://localhost:3000"
  exit 0
fi

tmux -f "$TMUX_CONF" new-session -d -s "$SESSION" -c "$PWD" -- "${SHELL:-bash}" -l
tmux -f "$TMUX_CONF" send-keys -t "$SESSION:0.0" 'npm run emulators' C-m
tmux -f "$TMUX_CONF" split-window -t "$SESSION:0" -h -c "$PWD"
tmux -f "$TMUX_CONF" send-keys -t "$SESSION:0.1" 'sleep 4 && npm run dev' C-m

echo "Started Firebase emulators + Next.js in tmux session: $SESSION"
echo "  Emulator UI: http://localhost:4000"
echo "  App:         http://localhost:3000/signup"
echo "Attach: tmux -f $TMUX_CONF attach -t $SESSION"
