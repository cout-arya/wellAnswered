#!/usr/bin/env bash
# Copies the online database into one locked file: backup.dump.gpg
#
# Needs Docker, and two settings:
#   DATABASE_URL     the address of the database
#   BACKUP_PASSWORD  locks the file. Without it a backup cannot be opened.
set -euo pipefail
: "${DATABASE_URL:?is not set}" "${BACKUP_PASSWORD:?is not set}"

POSTGRES=postgres:18-alpine # The version that the online database has.
work=$(mktemp -d)
box="backup-test-$$"
trap 'docker rm --force "$box" > /dev/null 2>&1 || true; rm -rf "$work"' EXIT

# Neon's shared "-pooler" address cannot be copied from, so the direct one is used.
export DATABASE_URL="${DATABASE_URL/-pooler./.}"
docker run --rm --env DATABASE_URL "$POSTGRES" \
  sh -c 'pg_dump "$DATABASE_URL" --format=custom --no-owner --no-acl' > "$work/backup.dump"

# A backup that was never restored is only a hope, so every one is tried.
docker run --detach --name "$box" --env POSTGRES_PASSWORD=only-for-this-test "$POSTGRES" > /dev/null
for _ in $(seq 60); do
  docker exec "$box" pg_isready --quiet --host 127.0.0.1 --username postgres && break
  sleep 1
done
docker exec "$box" createdb --username postgres copy
docker exec --interactive "$box" pg_restore --username postgres --dbname copy --no-owner --exit-on-error < "$work/backup.dump"
count() { docker exec "$box" psql --username postgres --dbname copy --tuples-only --no-align --command "SELECT count(*) FROM $1"; }
people=$(count '"user"')
updates=$(count '"_prisma_migrations"')
[ "$people" -gt 0 ] && [ "$updates" -gt 0 ] || { echo "The copy is empty." >&2; exit 1; }

gpg --batch --yes --pinentry-mode loopback --passphrase-fd 3 --symmetric --cipher-algo AES256 \
  --output backup.dump.gpg "$work/backup.dump" 3<<< "$BACKUP_PASSWORD"
echo "The backup was restored as a test: $people account(s), $updates database update(s). Size: $(wc -c < backup.dump.gpg) bytes."
