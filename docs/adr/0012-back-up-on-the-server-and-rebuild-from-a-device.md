# ADR-0012: Back up on the server and rebuild from a device

**Status:** Superseded by [ADR-0020](0020-daily-backups-on-the-same-disk.md) (2026-12-06)

## Context

The SQLite file on the home server is the only synced copy of the progress ([ADR-0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md)). After a sync, each device also holds the full rating log in its device store ([ADR-0004](0004-progress-is-a-log-of-every-rating.md)). The progress is a few MB.

Options: a server copy plus a rebuild from a device, the same with an off-site copy to Backblaze B2, a rebuild from a device only.

## Decision

A systemd timer on the home server runs `sqlite3 .backup` once a day into a backup folder outside the Docker volume, and keeps the last 14 copies. Since [ADR-0018](0018-the-server-holds-the-progress-with-a-retry-queue.md), devices do not hold the full log, and the rebuild is open again. Before that, the web app had a `Rebuild from this device` action that sends the full log and synced state of the device to the Sync API, which adds each entry it does not have.

## Consequences

- A bad write or a bad migration on the server can be undone from a daily copy.
- If the server disk fails, a device that synced recently can fill a new database.
- The rebuild uses the same "add what is missing" rule as a normal sync, so a rebuild cannot remove an entry.
- The off-site copy lost because it adds an account and a key on the server, and each device already holds a copy.
- If the disk fails and no device synced recently, the ratings since the last sync of each device are lost.
- `Rebuild from this device` is a new control in `Settings`. The feature spec must add it.
