#!/usr/bin/env bash
# Puts a backup into a new database. See "Backups" in the README.
#
#   DATABASE_URL=... db/restore.sh <file.dump.age> <private key file>
#
# Needs age, and Postgres tools at least as new as the database. Neon Auth must be turned on first: it creates the
# table with the users.

set -euo pipefail
umask 077

: "${DATABASE_URL:?must be set}"
file=${1:?"usage: db/restore.sh <file.dump.age> <private key file>"}
key=${2:?"usage: db/restore.sh <file.dump.age> <private key file>"}

query() { psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -Atc "$1"; }

[ "$(query "SELECT to_regclass('neon_auth.\"user\"') IS NOT NULL")" = t ] || {
  echo "Stopped: turn on Neon Auth for this database first." >&2
  exit 1
}
[ "$(query "SELECT to_regclass('public.user_settings') IS NULL AND NOT EXISTS (SELECT FROM neon_auth.\"user\")")" = t ] || {
  echo "Stopped: this database already has users or Ledig's tables. Use a new one." >&2
  exit 1
}

dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
age --decrypt --identity "$key" --output "$dir/dump" "$file"

# Everything in public, which every database already has, but only the users from Neon Auth.
pg_restore --list "$dir/dump" |
  grep -e ' TABLE DATA neon_auth user ' -e '^[0-9]*; [0-9]* [0-9]* [A-Z ]* public ' >"$dir/list"
pg_restore --dbname="$DATABASE_URL" --use-list="$dir/list" \
  --no-owner --no-privileges --exit-on-error --single-transaction "$dir/dump"

for table in 'neon_auth."user"' user_settings vacation_day_pools planned_days day_marks national_holidays; do
  echo "$table: $(query "SELECT count(*) FROM $table")"
done
echo "Restored. Everyone has to log in again."
