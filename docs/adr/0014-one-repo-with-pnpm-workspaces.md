# ADR-0014: One repo with pnpm workspaces

**Status:** Accepted (2026-12-06)

## Context

The project has three parts: the web app, the Sync API ([ADR-0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md)) and the card content ([ADR-0001](0001-card-content-as-markdown-in-the-repo.md)). The web app and the API share the shape of a log entry. One image holds the API and the built web app ([ADR-0011](0011-release-an-image-on-ghcr-that-the-home-server-pulls.md)).

## Decision

The repo `lyeyixian/leetcode-flashcards` holds all parts as pnpm workspaces: `web/` for the web app, `api/` for the Sync API, and `shared/` for the types that both use. `content/` stays a plain folder that the web app build reads.

## Consequences

- A change to the shape of a log entry changes `shared/`, and the type check fails in `web/` and `api/` until both match.
- One pull request can change the content, the web app and the API together.
- One GitHub Actions run checks all parts.
- `web/` must not import from `api/`, and `api/` must not import from `web/`. Shared code goes in `shared/`.
- All contributors must use pnpm.
