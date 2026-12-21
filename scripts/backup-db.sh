#!/usr/bin/env bash
# Copia online de la base SQLite de tribilines (segura con WAL).
# Cron sugerido: 15 3 * * * /opt/tribilines/scripts/backup-db.sh >> /home/bertium/backups/tribilines/cron.log 2>&1
set -euo pipefail

DEST="${TRIBILINES_BACKUP_DIR:-/home/bertium/backups/tribilines}"
CONTAINER="${TRIBILINES_CONTAINER:-tribilines}"
STAMP="$(date +%Y%m%d-%H%M%S)"
TMP="/data/.backup-${STAMP}.db"

mkdir -p "$DEST"

docker exec "$CONTAINER" node -e "
const Database = require('better-sqlite3');
const db = new Database('/data/tribilines.db', { readonly: true });
db.backup('${TMP}').then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
"

docker cp "${CONTAINER}:${TMP}" "${DEST}/tribilines-${STAMP}.db"
docker exec "$CONTAINER" rm -f "$TMP"
chmod 600 "${DEST}/tribilines-${STAMP}.db"
find "$DEST" -name 'tribilines-*.db' -mtime +14 -delete

echo "$(date '+%F %T') backup ok -> ${DEST}/tribilines-${STAMP}.db"
