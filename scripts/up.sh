#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

mkdir -p data

if [[ ! -d node_modules ]]; then
  npm install
fi

if ! node -e "require('better-sqlite3')" >/dev/null 2>&1; then
  npm rebuild better-sqlite3
fi

export PORT="${PORT:-3000}"
export HOST="${HOST:-0.0.0.0}"
export DATABASE_PATH="${DATABASE_PATH:-$ROOT/data/catraca.db}"
export PARTNER_API_KEY="${PARTNER_API_KEY:-catraca-partner-key}"
export GATEWAY_PROFILE="${GATEWAY_PROFILE:-default}"

node src/seed.js

if [[ -f data/server.pid ]] && kill -0 "$(cat data/server.pid)" 2>/dev/null; then
  echo "Catraca já está em execução (pid $(cat data/server.pid)) em http://127.0.0.1:${PORT}"
  exit 0
fi

python3 - "$ROOT" <<'PY'
import os, sys
root = sys.argv[1]
log_path = os.path.join(root, "data", "server.log")
pid_path = os.path.join(root, "data", "server.pid")

if os.fork() > 0:
    sys.exit(0)
os.setsid()
if os.fork() > 0:
    sys.exit(0)

os.chdir(root)
os.umask(0)
sys.stdout.flush()
sys.stderr.flush()
with open(log_path, "ab", buffering=0) as log, open(os.devnull, "rb") as devnull:
    os.dup2(devnull.fileno(), 0)
    os.dup2(log.fileno(), 1)
    os.dup2(log.fileno(), 2)
    with open(pid_path, "w", encoding="utf-8") as pid_file:
        pid_file.write(str(os.getpid()))
    os.execvpe("node", ["node", "src/server.js"], os.environ)
PY

for _ in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:${PORT}/health" >/dev/null; then
    echo "Catraca no ar: http://127.0.0.1:${PORT}"
    echo "Seed: org.a@catraca.local / org.b@catraca.local / participante@catraca.local"
    exit 0
  fi
  sleep 0.25
done

echo "Falha ao subir. Veja data/server.log" >&2
exit 1
