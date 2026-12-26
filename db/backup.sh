#!/usr/bin/env bash
# Saves the database to an encrypted file. Only the private key that belongs to backup-key.pub can open it.
# Runs every night in .github/workflows/backup.yml.
#
#   BACKUP_DATABASE_URL=... db/backup.sh ledig.dump.age
#
# Needs age, and a pg_dump that is at least as new as the database.

set -euo pipefail

: "${BACKUP_DATABASE_URL:?must be set}"
out=${1:?"usage: db/backup.sh <file>"}
key="$(dirname "$0")/backup-key.pub"

# From Neon Auth, only who the users are. Logins, Google's keys, signing keys and settings with secrets stay out:
# anyone can download the file, so it shouldn't hold more than what's needed to get the data back.
# Nothing unencrypted is written to disk.
pg_dump "$BACKUP_DATABASE_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=public --schema=neon_auth \
  $(for table in account session verification jwks project_config organization member invitation; do
    echo "--exclude-table-data=neon_auth.$table"
  done) |
  age --encrypt --recipients-file "$key" --output "$out"

echo "Saved $(wc -c <"$out" | tr -d ' ') bytes."
