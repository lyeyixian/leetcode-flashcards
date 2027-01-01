# ADR-0025: No sync API, with one SQLite database on the home server

**Status:** Accepted (2026-12-30)

## Context

ADR-0008 planned a sync API, built with Hono (ADR-0015) and described with OpenAPI (ADR-0016). It was reached through Tailscale Serve (ADR-0009), and it trusted the Tailscale identity of the owner (ADR-0010). The panel of ADR-0024 runs inside Infinitary and has no server of its own. On 28 December 2026 the owner chose one SQLite database for the ratings, the same layout as the journal panel (plan of 28 December 2026, decision 3).

Options: a sync API with SQLite on the home server, one SQLite database written by the panel, PostgreSQL on the job search app's server, a plain text file.

## Decision

The panel keeps its ratings in one SQLite database file in `~/srv/flashcards/` on the home server. The panel writes to that file directly. The project runs no sync API.

## Consequences

- No API, no OpenAPI page, no Hono server and no Tailscale identity check. ADR-0008, ADR-0009, ADR-0010, ADR-0015 and ADR-0016 are superseded by this record.
- One save takes about 20 ms in the owner's test with 36,500 ratings. The file was about 7 MB.
- PostgreSQL lost because it needs a way in from outside the job search app, a password and a fifth package.
- A plain text file lost on decision 3, since the journal panel uses SQLite and the owner chose the same layout.
- The panel has no HTTPS address of its own. How the Infinitary app reaches the home server is not yet set in the design.
