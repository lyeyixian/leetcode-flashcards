# ADR-0026: Node's built-in SQLite, not Drizzle on better-sqlite3

**Status:** Accepted (2026-12-31)

## Context

ADR-0017 chose Drizzle ORM on better-sqlite3 for the sync API. That API is gone (ADR-0025). The panel runs in Infinitary and writes one SQLite file itself (ADR-0025). A panel cannot install packages, so each package is a file the panel carries (ADR-0030). The plan of 28 December 2026 notes that Node, which runs the panel, has SQLite built in.

Options: Drizzle ORM on better-sqlite3, better-sqlite3 alone, the SQLite module built into Node.

## Decision

The panel uses the SQLite module built into Node (`node:sqlite`). It writes its SQL directly, with no database library.

## Consequences

- No package is added for the database. The panel keeps the four packages of ADR-0030.
- ADR-0017 is superseded by this record.
- Drizzle's query helpers and migration tool are not used. Table changes are written as SQL.
- better-sqlite3 lost because it adds a package and a build step, and the built-in module covers this panel's needs.
