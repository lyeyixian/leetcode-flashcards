# Stack

The frameworks and libraries, each with its job. A row marked "Proposed" is not agreed yet.

| Layer | Choice | Job | Status |
|---|---|---|---|
| Language | TypeScript | All app code, in the web app and the Sync API | [ADR-0003](../adr/0003-react-with-vite-and-typescript.md), [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| Repo layout | One repo: `web/`, `api/` and `shared/` as pnpm workspaces, and `content/` | Keeps the web app and the API apart, with shared types | [ADR-0014](../adr/0014-one-repo-with-pnpm-workspaces.md) |
| Content format | Markdown with YAML front matter | Problem cards and pattern pages in `content/` | [ADR-0001](../adr/0001-card-content-as-markdown-in-the-repo.md) |
| Content build | `gray-matter` and `zod`, in a Vite plugin | Reads the cards, the pattern pages and the list files at build time, and fails the build on a file that breaks the format | Proposed |
| UI framework | React | All pages and the session state | [ADR-0003](../adr/0003-react-with-vite-and-typescript.md) |
| Routing | React Router | The pages and the bottom menu | Proposed |
| Build | Vite | Builds the static files of the web app | [ADR-0003](../adr/0003-react-with-vite-and-typescript.md) |
| Offline and install | `vite-plugin-pwa` (Workbox) | The service worker cache and the home screen manifest | Proposed |
| Scheduler | `ts-fsrs` | Calculates the next due date of each card | [ADR-0002](../adr/0002-fsrs-schedules-the-reviews.md) |
| Device store | IndexedDB, through Dexie | The rating log and the settings on one device | [ADR-0004](../adr/0004-progress-is-a-log-of-every-rating.md) |
| API framework | Hono on Node.js, with the `hc` typed client | The sync routes, and typed calls from the web app | [ADR-0015](../adr/0015-hono-for-the-sync-api.md) |
| API schemas and docs | Zod, `@hono/zod-openapi`, `@scalar/hono-api-reference` | Checks each request, and serves the OpenAPI document at `/api/openapi.json` and the docs page at `/api/docs` | [ADR-0016](../adr/0016-openapi-docs-from-zod-schemas-with-the-hc-client.md) |
| Progress database | SQLite, one file | The rating log and the synced state of all devices | [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| Database access | Drizzle ORM, `better-sqlite3`, `drizzle-kit` | Typed queries, and SQL migration files that run at start | [ADR-0017](../adr/0017-drizzle-orm-on-better-sqlite3.md) |
| Unit tests | Vitest | The scheduler, the log merge, the content parser and the API routes | Proposed |
| End-to-end tests | Playwright, iPhone viewport | A practice session, offline and online | Proposed |
| Checks | GitHub Actions on each pull request | Type check, lint, unit tests, end-to-end tests and the build must pass | Proposed |
| Release | GitHub Actions, GHCR, a systemd timer | Builds the image on each merge and pulls it to the home server | [ADR-0011](../adr/0011-release-an-image-on-ghcr-that-the-home-server-pulls.md) |
| Runtime | Docker Compose on the home server | Runs the Sync API | [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| Access | Tailscale Serve | HTTPS on the tailnet, and the login of each request | [ADR-0009](../adr/0009-reach-the-home-server-through-tailscale-serve.md), [ADR-0010](../adr/0010-the-api-trusts-the-tailscale-identity-of-the-owner.md) |
| Backup | A daily `sqlite3 .backup` on a systemd timer, 14 copies kept | Undoes a bad write on the server | [ADR-0012](../adr/0012-back-up-on-the-server-and-rebuild-from-a-device.md) |
