#!/bin/sh
# Nightly backup: mongodump plus the signed-agreement PDFs, gzip-encrypted.
# Usage: BACKUP_PASSPHRASE=... ./scripts/backup.sh
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
STAMP="$(date +%Y%m%d-%H%M)"
OUT="${ROOT}/backups"
mkdir -p "$OUT"
ARCHIVE="$OUT/igas-$STAMP.tar.gz"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
: "${MONGODB_URI:?Set MONGODB_URI}"

docker exec igas-mongo mongodump --uri="$MONGODB_URI" --archive --gzip > "$OUT/mongo-$STAMP.archive.gz"
tar -czf "$ARCHIVE" -C "$OUT" "mongo-$STAMP.archive.gz" -C "$ROOT" storage
openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSPHRASE -in "$ARCHIVE" -out "$ARCHIVE.enc"
rm -f "$ARCHIVE" "$OUT/mongo-$STAMP.archive.gz"
find "$OUT" -name 'igas-*.tar.gz.enc' -mtime +30 -delete
echo "Wrote $ARCHIVE.enc"
