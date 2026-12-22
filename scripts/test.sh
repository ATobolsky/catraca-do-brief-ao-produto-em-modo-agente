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

TEST_PORT="${TEST_PORT:-3010}"
TEST_DB="$ROOT/data/test.db"

cleanup() {
  if [[ -f data/test-server.pid ]]; then
    local pid
    pid="$(cat data/test-server.pid)"
    kill "$pid" 2>/dev/null || true
    rm -f data/test-server.pid
  fi
}
trap cleanup EXIT

if [[ -f data/test-server.pid ]] && kill -0 "$(cat data/test-server.pid)" 2>/dev/null; then
  kill "$(cat data/test-server.pid)" 2>/dev/null || true
fi

if command -v lsof >/dev/null 2>&1; then
  PIDS="$(lsof -tiTCP:"$TEST_PORT" -sTCP:LISTEN || true)"
  if [[ -n "${PIDS}" ]]; then
    echo "$PIDS" | xargs -n 1 kill 2>/dev/null || true
  fi
fi

rm -f "$TEST_DB" "$TEST_DB-wal" "$TEST_DB-shm"

export PORT="$TEST_PORT"
export HOST="127.0.0.1"
export DATABASE_PATH="$TEST_DB"
export PARTNER_API_KEY="catraca-partner-key"
export GATEWAY_PROFILE="test"
export BASE_URL="http://127.0.0.1:${TEST_PORT}"

node src/seed.js
node src/server.js > data/test-server.log 2>&1 &
echo $! > data/test-server.pid

for _ in $(seq 1 40); do
  if curl -sf "${BASE_URL}/health" >/dev/null; then
    break
  fi
  sleep 0.25
done

if ! curl -sf "${BASE_URL}/health" >/dev/null; then
  echo "Servidor de teste não subiu. Veja data/test-server.log" >&2
  cat data/test-server.log >&2 || true
  exit 1
fi

echo "== Gates / testes Catraca =="
node --test --test-concurrency=1 tests/*.test.js
echo "== Gates OK =="
