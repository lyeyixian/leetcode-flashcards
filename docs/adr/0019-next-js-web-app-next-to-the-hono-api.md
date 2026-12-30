# ADR-0019: A Next.js web app next to the Hono API

**Status:** Superseded by [ADR-0024](0024-run-the-flashcards-as-an-infinitary-panel.md) (2026-12-30)

## Context

[ADR-0003](0003-react-with-vite-and-typescript.md) chose React with Vite because the site had to work offline as static files. Since [ADR-0018](0018-the-server-holds-the-progress-with-a-retry-queue.md), the site needs a connection, so a web server can render pages. The owner's job search app uses a Next.js web app next to a Hono API, and the owner wants the same pattern here.

Options: keep React with Vite served by the Hono API, Next.js in its own container.

## Decision

The web app is a Next.js app with the App Router and TypeScript, in `web/`. It runs as its own container next to the Sync API, in the same Compose project. The browser calls the Sync API at `/api` with the Hono `hc` client ([ADR-0016](0016-openapi-docs-from-zod-schemas-with-the-hc-client.md)).

## Consequences

- Next.js routes the pages from `web/app/`. The web app needs no router library.
- Next.js can read `content/` on the server, so the build does not need a separate content step.
- The home server runs two containers, and the release builds two images ([ADR-0011](0011-release-an-image-on-ghcr-that-the-home-server-pulls.md)).
- The two apps follow the same pattern, so a change in one is easy to copy to the other.
- Vite lost because the owner wants one pattern across the two apps.
- A Next.js server uses more memory than static files. The home server has about 13 GiB free.
