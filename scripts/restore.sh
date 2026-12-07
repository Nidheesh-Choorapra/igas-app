#!/bin/sh
# Restore a backup made by backup.sh into the database named by RESTORE_DB (default igas_restore).
# Usage: BACKUP_PASSPHRASE=... ./scripts/restore.sh backups/igas-YYYYmmdd-HHMM.tar.gz.enc
set -eu
FILE="${1:?Pass the .enc backup file}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
: "${MONGODB_URI:?Set MONGODB_URI}"
RESTORE_DB="${RESTORE_DB:-igas_restore}"
WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$FILE" -out "$WORKDIR/backup.tar.gz"
tar -xzf "$WORKDIR/backup.tar.gz" -C "$WORKDIR"
ARCHIVE="$(find "$WORKDIR" -name 'mongo-*.archive.gz' | head -n 1)"
docker cp "$ARCHIVE" igas-mongo:/tmp/restore.archive.gz
docker exec igas-mongo mongorestore --uri="$MONGODB_URI" --nsFrom='igas.*' --nsTo="${RESTORE_DB}.*" --archive=/tmp/restore.archive.gz --gzip --drop
echo "Restored into ${RESTORE_DB}. Check it, then copy the storage folder back by hand if you need the PDFs."
