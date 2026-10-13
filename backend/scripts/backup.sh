#!/usr/bin/env bash
# Daily backup of the Girvi app: full database (public + sandbox schemas) and the
# uploads folder (customer/jewellery photos).
#
# Installed as a cron job by .github/workflows/deploy.yml (02:30 server time).
# Run manually any time:  bash backend/scripts/backup.sh
#
# Settings (optional environment variables):
#   GIRVI_BACKUP_DIR        where backups go           (default: ~/girvi-backups)
#   GIRVI_BACKUP_KEEP_DAYS  delete backups older than  (default: 14)
#
# Restore the database:   pg_restore --clean --if-exists --no-owner -d <dbname> girvi_db_<stamp>.dump
# Restore photos:         tar -xzf girvi_uploads_<stamp>.tar.gz -C /var/www/girvi/backend
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${GIRVI_BACKUP_DIR:-$HOME/girvi-backups}"
KEEP_DAYS="${GIRVI_BACKUP_KEEP_DAYS:-14}"
ENV_FILE="$BACKEND_DIR/.env"

# Read a value from backend/.env without executing the file.
env_value() {
  grep -E "^$1=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/" | tr -d '\r'
}

[ -f "$ENV_FILE" ] || { echo "$(date '+%F %T') ERROR: $ENV_FILE not found" >&2; exit 1; }

export PGHOST="$(env_value DB_HOST)"
export PGPORT="$(env_value DB_PORT)"
export PGUSER="$(env_value DB_USER)"
export PGPASSWORD="$(env_value DB_PASSWORD)"
export PGDATABASE="$(env_value DB_NAME)"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date +%F_%H%M)"
DB_FILE="$BACKUP_DIR/girvi_db_$STAMP.dump"

# Write to a temp name first so a failed dump never looks like a good backup.
pg_dump --format=custom --no-owner --file="$DB_FILE.part"
mv "$DB_FILE.part" "$DB_FILE"
echo "$(date '+%F %T') database backup: $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"

if [ -d "$BACKEND_DIR/uploads" ]; then
  tar -czf "$BACKUP_DIR/girvi_uploads_$STAMP.tar.gz" -C "$BACKEND_DIR" uploads
  echo "$(date '+%F %T') photos backup:   $BACKUP_DIR/girvi_uploads_$STAMP.tar.gz"
fi

# Retention: only touches this script's own files.
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'girvi_db_*.dump' -o -name 'girvi_uploads_*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'girvi_db_*.dump.part' -mtime +1 -delete
