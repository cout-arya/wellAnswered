#!/usr/bin/env bash
# Puts a backup into an empty database:
#
#   BACKUP_PASSWORD=... ./restore.sh backup.dump.gpg "postgresql://..."
#
# Restore into a new Neon branch or project, look at it, and only then point the
# app at it. A database that already has tables is refused.
set -euo pipefail
file=${1:?"Name the backup file."}
export DATABASE_URL=${2:?"Give the address of an empty database."}
: "${BACKUP_PASSWORD:?is not set}"
export DATABASE_URL="${DATABASE_URL/-pooler./.}"

POSTGRES=postgres:18-alpine
# RESTORE_NETWORK is for a database in Docker on this computer.
run() { docker run --rm --interactive ${RESTORE_NETWORK:+--network "$RESTORE_NETWORK"} --env DATABASE_URL "$POSTGRES" sh -c "$1"; }

tables=$(run "psql \"\$DATABASE_URL\" --tuples-only --no-align --command \"SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'\"" < /dev/null)
[ "$tables" = 0 ] || { echo "This database already has $tables tables. Choose an empty one." >&2; exit 1; }

gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 --decrypt "$file" 3<<< "$BACKUP_PASSWORD" |
  run 'pg_restore --dbname "$DATABASE_URL" --no-owner --no-acl --exit-on-error'
echo "The backup is restored."
