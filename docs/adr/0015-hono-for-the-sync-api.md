# ADR-0015: Hono for the Sync API

**Status:** Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) (2026-12-30)

## Context

The Sync API ([ADR-0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md)) has about three routes: add log entries, get the entries that a device does not have, and save the synced state. The web app and the API share types in `shared/` ([ADR-0014](0014-one-repo-with-pnpm-workspaces.md)).

Options: Hono, Fastify, Express.

## Decision

The Sync API uses Hono on Node.js, through `@hono/node-server`. The web app calls the API with the Hono typed client (`hc`).

## Consequences

- A change to a route changes the type of its call in the web app. The type check fails until both sides match.
- Hono uses the web-standard `Request` and `Response`, so a route test needs no running server.
- Fastify lost because its plugins and schema checks give little to three routes, and it has no typed client without more tools.
- Express lost because it has no built-in types, and an error in async code needs extra handling.
- Hono has fewer guides and examples than Express or Fastify.
