#!/bin/zsh
set -eu
cd -- "${0:A:h}"
if ! command -v node >/dev/null; then
  for candidate in "$HOME"/.nvm/versions/node/v*/bin/node(NOn) /opt/homebrew/bin/node /usr/local/bin/node; do
    if [[ -x "$candidate" ]]; then export PATH="${candidate:h}:$PATH"; break; fi
  done
fi
if ! command -v node >/dev/null; then
  echo 'Bitte Node.js mit npm installieren und erneut starten.'
  exit 1
fi
umask 077
echo 'Das Terminal kann während der Aufnahme im Hintergrund bleiben.'
echo 'Nach drei Stunden endet der Empfang. Mit Ctrl-C kannst du ihn früher beenden.'
node studio/empfang.cjs &
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' INT TERM EXIT
for n in {1..30}; do
  if ! kill -0 "$pid" 2>/dev/null; then wait "$pid"; exit 1; fi
  if curl --silent --fail --max-time 1 --noproxy '*' http://127.0.0.1:8745/status >/dev/null; then
    open http://127.0.0.1:8745/
    break
  fi
  sleep 0.2
done
wait "$pid"
trap - INT TERM EXIT
