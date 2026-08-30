#!/bin/sh
set -eu

# SQLite needs a real directory. On Railway that is the volume, e.g. file:/data/prod.db
db_url="${DATABASE_URL:-}"
case "$db_url" in
  file:*)
    db_path="${db_url#file:}"
    mkdir -p "$(dirname "$db_path")"
    ;;
esac

npx prisma generate
npx prisma db push
exec npx next start --hostname 0.0.0.0 --port "${PORT:-3000}"
