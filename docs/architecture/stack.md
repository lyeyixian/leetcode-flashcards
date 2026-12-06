# Stack

The frameworks and libraries, each with its job. A row marked "Proposed" is not agreed yet.

| Layer | Choice | Job | Status |
|---|---|---|---|
| Language | TypeScript | All app code, in the web app and the Sync API | [ADR-0019](../adr/0019-next-js-web-app-next-to-the-hono-api.md), [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| Repo layout | One repo: `web/`, `api/` and `shared/` as pnpm workspaces, and `content/` | Keeps the web app and the API apart, with shared types | [ADR-0014](../adr/0014-one-repo-with-pnpm-workspaces.md) |
| Content format | Markdown with YAML front matter, and YAML list files | Problem cards, pattern pages and lists in `content/` | [ADR-0001](../adr/0001-card-content-as-markdown-in-the-repo.md), [ADR-0021](../adr/0021-one-yaml-file-per-list.md) |
| Content reader | `gray-matter` and `zod`, in the web app | Reads `content/` on the server, and fails the build on a file that breaks the format | [ADR-0021](../adr/0021-one-yaml-file-per-list.md) |
| Web framework | Next.js, App Router, React | All pages and the session state | [ADR-0019](../adr/0019-next-js-web-app-next-to-the-hono-api.md) |
| Home screen | The Next.js `app/manifest.ts` | The icon and the full screen mode on the home screen | Proposed |
| Scheduler | `ts-fsrs` | Calculates the next due date of each card | [ADR-0002](../adr/0002-fsrs-schedules-the-reviews.md) |
| Retry queue | `localStorage` | Keeps a rating that failed to send | [ADR-0018](../adr/0018-the-server-holds-the-progress-with-a-retry-queue.md) |
| API client | Hono `hc` | Typed calls from the browser to the Sync API | [ADR-0016](../adr/0016-openapi-docs-from-zod-schemas-with-the-hc-client.md) |
| API framework | Hono on Node.js | The sync routes | [ADR-0015](../adr/0015-hono-for-the-sync-api.md) |
| API schemas and docs | Zod, `@hono/zod-openapi`, `@scalar/hono-api-reference` | Checks each request, and serves the OpenAPI document at `/api/openapi.json` and the docs page at `/api/docs` | [ADR-0016](../adr/0016-openapi-docs-from-zod-schemas-with-the-hc-client.md) |
| Progress database | SQLite, one file | The rating log and the synced state of all devices | [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| Database access | Drizzle ORM, `better-sqlite3`, `drizzle-kit` | Typed queries, and SQL migration files that run at start | [ADR-0017](../adr/0017-drizzle-orm-on-better-sqlite3.md) |
| Lint and format | Biome | Lint and format of all TypeScript | [ADR-0023](../adr/0023-three-test-layers-and-checks-on-each-pull-request.md) |
| Unit and API tests | Vitest | The scheduler, the cards of a day, the content reader, and each API route in-process | [ADR-0023](../adr/0023-three-test-layers-and-checks-on-each-pull-request.md) |
| Browser tests | Playwright, iPhone and desktop sizes | One test for each acceptance criterion | [ADR-0023](../adr/0023-three-test-layers-and-checks-on-each-pull-request.md) |
| Checks | GitHub Actions on each pull request | Lint, type check, Vitest, Playwright and the image build must pass | [ADR-0023](../adr/0023-three-test-layers-and-checks-on-each-pull-request.md) |
| Release | GitHub Actions, GHCR, a systemd timer | Builds the two images on each merge and pulls them to the home server | [ADR-0011](../adr/0011-release-an-image-on-ghcr-that-the-home-server-pulls.md) |
| Runtime | Docker Compose on the home server | Runs the web app and the Sync API | [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md), [ADR-0019](../adr/0019-next-js-web-app-next-to-the-hono-api.md) |
| Access | Tailscale Serve | HTTPS on the tailnet, and the login of each request | [ADR-0009](../adr/0009-reach-the-home-server-through-tailscale-serve.md), [ADR-0010](../adr/0010-the-api-trusts-the-tailscale-identity-of-the-owner.md) |
| Backup | A daily `sqlite3 .backup` on a systemd timer, 14 copies kept | Undoes a bad write on the server | [ADR-0020](../adr/0020-daily-backups-on-the-same-disk.md) |
