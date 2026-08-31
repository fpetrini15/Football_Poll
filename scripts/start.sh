#!/bin/sh
set -eu

# SQLite is a file. On Railway it must live on the attached volume or every
# deploy starts with an empty database (setup / re-invite loop).
db_url="${DATABASE_URL:-}"

if [ -n "${RAILWAY_ENVIRONMENT:-}" ]; then
  mount="${RAILWAY_VOLUME_MOUNT_PATH:-}"
  if [ -z "$mount" ]; then
    echo "Railway has no volume on this service." >&2
    echo "Add a volume (mount path /data) and set DATABASE_URL=file:/data/prod.db" >&2
    echo "Without that, accounts and invites disappear on every deploy." >&2
    exit 1
  fi
  mount="${mount%/}"
  volume_db="file:${mount}/prod.db"

  db_path=""
  case "$db_url" in
    file:*) db_path="${db_url#file:}" ;;
  esac

  abs=""
  case "$db_path" in
    "") abs="" ;;
    /*) abs="$db_path" ;;
    *) abs="$(pwd)/${db_path#./}" ;;
  esac

  on_volume=0
  case "$abs" in
    "$mount"|"$mount"/*) on_volume=1 ;;
  esac

  if [ "$on_volume" -ne 1 ]; then
    echo "DATABASE_URL is not on the Railway volume (${mount})." >&2
    echo "Was: ${db_url:-unset}" >&2
    echo "Using ${volume_db} so accounts survive redeploys." >&2
    DATABASE_URL="$volume_db"
    export DATABASE_URL
    db_url="$DATABASE_URL"
  fi
fi

case "$db_url" in
  file:*)
    db_path="${db_url#file:}"
    mkdir -p "$(dirname "$db_path")"
    if [ -f "$db_path" ]; then
      echo "SQLite: reusing ${db_path} ($(wc -c < "$db_path") bytes)"
    else
      echo "SQLite: creating ${db_path}"
    fi
    ;;
  "")
    echo "DATABASE_URL is not set." >&2
    exit 1
    ;;
  *)
    echo "Database: ${db_url}"
    ;;
esac

npx prisma generate
npx prisma db push
# exec the Next binary so Railway's SIGTERM on replace is not wrapped by npm
# (npx/npm report SIGTERM as "command failed" even though the container was stopped on purpose)
exec ./node_modules/.bin/next start --hostname 0.0.0.0 --port "${PORT:-3000}"
