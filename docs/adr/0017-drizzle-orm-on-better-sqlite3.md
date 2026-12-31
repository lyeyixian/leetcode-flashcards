# ADR-0017: Drizzle ORM on better-sqlite3

**Status:** Superseded by [ADR-0026](0026-node-built-in-sqlite-not-drizzle.md) (2026-12-31)

## Context

The Sync API keeps the rating log and the synced state in one SQLite file ([ADR-0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md)). The schema will change over time, for example when the FSRS tuning arrives ([ADR-0013](0013-tune-the-fsrs-weights-after-version-1.md)). The owner wants typed queries and migration tools.

Options: `better-sqlite3` alone, the built-in `node:sqlite`, Drizzle ORM on `better-sqlite3`.

## Decision

The Sync API uses Drizzle ORM with the `better-sqlite3` driver. The schema is in `api/src/db/schema.ts`. `drizzle-kit generate` writes each migration as an SQL file in `api/drizzle/`, and the Sync API runs the pending migrations at start.

## Consequences

- A query that uses a column that is not in the schema fails the type check.
- Each schema change is an SQL file in a pull request, and the server applies it on the next release.
- The daily backup ([ADR-0012](0012-back-up-on-the-server-and-rebuild-from-a-device.md)) is the way back from a bad migration.
- The image holds the native module of `better-sqlite3`, built for Linux x64.
- `better-sqlite3` alone lost because it has no types for queries and no migration tool.
- `node:sqlite` lost because Node did not mark it stable yet.
- Drizzle adds two packages and its own query style for two tables.
