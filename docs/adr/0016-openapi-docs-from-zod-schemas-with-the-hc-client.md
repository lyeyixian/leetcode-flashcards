# ADR-0016: OpenAPI docs from Zod schemas, with the hc client

**Status:** Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) (2026-12-30)

## Context

The owner wants OpenAPI docs for the Sync API, as the job search app has. The job search app writes `docs/api/openapi.json` and generates its web client with Orval, because there the two apps share no code. In this repo the web app and the API share `shared/` ([ADR-0014](0014-one-repo-with-pnpm-workspaces.md)), and the web app uses the Hono `hc` client ([ADR-0015](0015-hono-for-the-sync-api.md)).

Options: match the job search app with a committed `openapi.json` and an Orval client, OpenAPI docs with the `hc` client.

## Decision

Each route uses `createRoute` from `@hono/zod-openapi`, with Zod schemas for the request and the response. The Sync API serves the OpenAPI 3.1 document at `/api/openapi.json` and a Scalar docs page at `/api/docs`, through `@scalar/hono-api-reference`. The web app keeps the `hc` client. The repo holds no copy of the OpenAPI document.

## Consequences

- One Zod schema gives the request check, the types of the `hc` client and the docs.
- The docs come from the code that runs, so they cannot go out of date.
- The docs page is on the tailnet only ([ADR-0009](0009-reach-the-home-server-through-tailscale-serve.md)), and it needs the owner login like each other route ([ADR-0010](0010-the-api-trusts-the-tailscale-identity-of-the-owner.md)).
- A change to the API does not show as a diff of an OpenAPI file in a pull request.
- The Orval setup lost because it adds a generation step and a check, and its reason in the job search app, apps that share no code, does not hold here.
- This app and the job search app use two different client patterns.
