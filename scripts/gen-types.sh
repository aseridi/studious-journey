#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" = "0" ]; then echo "Run as a non-root user (initdb refuses root)." >&2; exit 1; fi

find_pgbin() {
  if [ -n "${PGBIN:-}" ]; then printf '%s' "$PGBIN"; return 0; fi

  if command -v initdb >/dev/null 2>&1; then
    dirname "$(command -v initdb)"; return 0
  fi

  if command -v pg_config >/dev/null 2>&1; then
    local d
    d=$(pg_config --bindir 2>/dev/null || true)
    if [ -n "$d" ] && [ -x "$d/initdb" ]; then printf '%s' "$d"; return 0; fi
  fi

  local d
  for d in $(ls -d \
        /opt/homebrew/opt/postgresql@*/bin \
        /usr/local/opt/postgresql@*/bin \
        /Applications/Postgres.app/Contents/Versions/*/bin \
        /usr/lib/postgresql/*/bin \
        /usr/pgsql-*/bin \
        /opt/homebrew/bin \
        /usr/local/bin \
        2>/dev/null | sort -Vr); do
    if [ -x "$d/initdb" ]; then printf '%s' "$d"; return 0; fi
  done

  return 1
}

if ! PGBIN=$(find_pgbin) || [ ! -x "$PGBIN/initdb" ]; then
  cat >&2 <<'MSG'
Could not find initdb.

This script builds a throwaway Postgres from supabase/migrations, so it needs
a full Postgres install, not just the client tools. If `psql` works but this
does not, you likely have Homebrew's libpq, which ships psql without initdb.

  macOS     brew install postgresql@16
  Debian    sudo apt install postgresql
  Fedora    sudo dnf install postgresql-server

Already installed somewhere unusual? Point at it directly:

  PGBIN=/path/to/postgres/bin npm run db:types
MSG
  exit 1
fi

PSQL="$PGBIN/psql"
DATA=$(mktemp -d)/pgdata
SOCK=$(mktemp -d)/sock
mkdir -p "$DATA" "$SOCK"

cleanup() { "$PGBIN/pg_ctl" -D "$DATA" stop -s -m immediate >/dev/null 2>&1 || true; }
trap cleanup EXIT

"$PGBIN/initdb" -U postgres -A trust "$DATA" >/dev/null
"$PGBIN/pg_ctl" -D "$DATA" -o "-k $SOCK -h ''" -l /dev/null start >/dev/null

for _ in $(seq 1 30); do
  "$PGBIN/pg_isready" -h "$SOCK" -q && break
  sleep 0.5
done
"$PGBIN/pg_isready" -h "$SOCK" -q || { echo "Postgres did not start." >&2; exit 1; }

"$PSQL" -h "$SOCK" -U postgres -q -c "CREATE DATABASE sb;"
"$PSQL" -h "$SOCK" -U postgres -d sb -q -v ON_ERROR_STOP=1 <<'SQL'
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS storage;
CREATE TABLE IF NOT EXISTS auth.users (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), email TEXT);
CREATE TABLE IF NOT EXISTS storage.buckets (id TEXT PRIMARY KEY, name TEXT, public BOOLEAN);
CREATE TABLE IF NOT EXISTS storage.objects (id UUID DEFAULT uuid_generate_v4(), bucket_id TEXT, name TEXT, owner UUID);
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$ SELECT NULL::UUID $$ LANGUAGE sql;
CREATE OR REPLACE FUNCTION auth.role() RETURNS TEXT AS $$ SELECT 'authenticated'::TEXT $$ LANGUAGE sql;
CREATE OR REPLACE FUNCTION storage.foldername(name TEXT) RETURNS TEXT[] AS $$ SELECT string_to_array(name,'/') $$ LANGUAGE sql;
DO $$ BEGIN CREATE ROLE authenticated; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE service_role; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE DOMAIN vector AS REAL[];
SQL

TMPMIG=$(mktemp -d)
for m in supabase/migrations/*.sql; do
  sed -E 's/CREATE EXTENSION IF NOT EXISTS "vector";//; s/\bvector\(([0-9]+)\)/real[]/g' "$m" \
    > "$TMPMIG/$(basename "$m")"
done

for m in "$TMPMIG"/*.sql; do
  if ! out=$("$PSQL" -h "$SOCK" -U postgres -d sb -v ON_ERROR_STOP=1 -f "$m" 2>&1); then
    if echo "$out" | grep -q 'access method "ivfflat" does not exist'; then
      echo "  ok   $(basename "$m") (skipped pgvector index)"
    else
      echo "  FAIL $(basename "$m")"; echo "$out" | grep -i error | head -3; exit 1
    fi
  else
    echo "  ok   $(basename "$m")"
  fi
done

PGSOCK="$SOCK" python3 scripts/gen-types.py
