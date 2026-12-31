# ADR-0020: Daily backups on the same disk

**Status:** Superseded by [ADR-0028](0028-one-checked-daily-copy-of-the-ratings-database.md) (2027-01-01)

## Context

[ADR-0012](0012-back-up-on-the-server-and-rebuild-from-a-device.md) paired a daily copy on the server with a rebuild from a device. Since [ADR-0018](0018-the-server-holds-the-progress-with-a-retry-queue.md), devices do not hold the full log, so the rebuild is gone. The SQLite file on the home server is the only full copy of the progress.

Options: an encrypted copy off-site to Backblaze B2, a copy to the Mac over Tailscale, copies on the same disk only.

## Decision

A systemd timer on the home server runs `sqlite3 .backup` once a day into a backup folder outside the Docker volume, and keeps the last 14 copies. The project has no copy off the home server.

## Consequences

- A bad write or a bad migration can be undone from a daily copy.
- If the disk of the home server fails, all the progress is lost. The card content is safe in the repo.
- No new account and no key on the server.
- Backblaze B2 lost because the owner does not want a new account for this data.
- The copy to the Mac lost because the Mac is not always awake.
