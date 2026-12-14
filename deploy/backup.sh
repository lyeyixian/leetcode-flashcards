#!/usr/bin/env bash
# Copies the progress database into BACKUP_DIR, and keeps the last 14 copies (ADR-0020).
# The backup timer runs it once a day. It needs the sqlite3 package on the home server.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/leetcode-flashcards}"
VOLUME="${VOLUME:-leetcode-flashcards-progress}"
KEEP="${KEEP:-14}"

source_dir="$(docker volume inspect --format '{{ .Mountpoint }}' "$VOLUME")"
mkdir -p "$BACKUP_DIR"
# .backup makes a consistent copy while the API writes.
sqlite3 "$source_dir/progress.db" ".backup '$BACKUP_DIR/progress-$(date +%F).db'"
ls -1t "$BACKUP_DIR"/progress-*.db | tail -n +"$((KEEP + 1))" | xargs -r rm --
