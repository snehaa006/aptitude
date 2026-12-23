#!/usr/bin/env bash
# Rebuild a throwaway local database, apply every migration, run every test.
# Needs a running local Postgres. Supabase itself is never touched.
set -euo pipefail

export PATH="/opt/homebrew/opt/postgresql@14/bin:/opt/homebrew/bin:$PATH"
DB="${SYNAPSE_TEST_DB:-synapse_local}"
HERE="$(cd "$(dirname "$0")" && pwd)"

echo "==> rebuilding $DB"
dropdb --if-exists "$DB"
createdb "$DB"
psql -q -d "$DB" -v ON_ERROR_STOP=1 -c "create extension if not exists pgcrypto;"
psql -q -d "$DB" -v ON_ERROR_STOP=1 -f "$HERE/00_supabase_stub.sql"

echo "==> applying migrations"
for f in "$HERE"/../migrations/*.sql; do
  printf '    %-42s' "$(basename "$f")"
  psql -q -d "$DB" -v ON_ERROR_STOP=1 -f "$f" > /dev/null
  echo "ok"
done

echo "==> running tests"
pass=0
for f in "$HERE"/0[123]_*.sql; do
  echo "    $(basename "$f")"
  out=$(psql -q -d "$DB" -v ON_ERROR_STOP=1 -f "$f" 2>&1)
  if echo "$out" | grep -q "FAIL\|ERROR"; then
    echo "$out" | grep -E "FAIL|ERROR" | sed 's/^/      /'
    echo "FAILED"
    exit 1
  fi
  pass=$((pass + $(echo "$out" | grep -c "PASS" || true)))
done

echo "==> $pass assertions passed"
