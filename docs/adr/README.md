# Architecture decisions

One file per decision. A decision that changes gets a new file, and the status of the old file names the file that replaces it.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-card-content-as-markdown-in-the-repo.md) | Card content as Markdown files in the repo | Accepted |
| [0002](0002-fsrs-schedules-the-reviews.md) | FSRS schedules the reviews | Accepted |
| [0003](0003-react-with-vite-and-typescript.md) | React with Vite and TypeScript | Superseded by [0019](0019-next-js-web-app-next-to-the-hono-api.md) |
| [0004](0004-progress-is-a-log-of-every-rating.md) | Progress is a log of every rating | Accepted |
| [0005](0005-supabase-holds-the-synced-progress.md) | Supabase holds the synced progress | Superseded by [0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md) |
| [0006](0006-sign-in-with-github-through-supabase-auth.md) | Sign in with GitHub through Supabase Auth | Superseded by [0010](0010-the-api-trusts-the-tailscale-identity-of-the-owner.md) |
| [0007](0007-host-the-site-on-the-home-server.md) | Host the site on the home server | Superseded by [ADR-0024](0024-run-the-flashcards-as-an-infinitary-panel.md) |
| [0008](0008-a-small-sync-api-with-sqlite-on-the-home-server.md) | A small sync API with SQLite on the home server | Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) |
| [0009](0009-reach-the-home-server-through-tailscale-serve.md) | Reach the home server through Tailscale Serve | Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) |
| [0010](0010-the-api-trusts-the-tailscale-identity-of-the-owner.md) | The API trusts the Tailscale identity of the owner | Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) |
| [0011](0011-release-an-image-on-ghcr-that-the-home-server-pulls.md) | Release an image on GHCR that the home server pulls | Superseded by [ADR-0024](0024-run-the-flashcards-as-an-infinitary-panel.md) |
| [0012](0012-back-up-on-the-server-and-rebuild-from-a-device.md) | Back up on the server and rebuild from a device | Superseded by [0020](0020-daily-backups-on-the-same-disk.md) |
| [0013](0013-tune-the-fsrs-weights-after-version-1.md) | Tune the FSRS weights after version 1 | Accepted |
| [0014](0014-one-repo-with-pnpm-workspaces.md) | One repo with pnpm workspaces | Superseded by [ADR-0029](0029-copy-the-panels-code-to-this-repo-with-a-script.md) |
| [0015](0015-hono-for-the-sync-api.md) | Hono for the Sync API | Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) |
| [0016](0016-openapi-docs-from-zod-schemas-with-the-hc-client.md) | OpenAPI docs from Zod schemas, with the hc client | Superseded by [ADR-0025](0025-no-sync-api-with-one-sqlite-database.md) |
| [0017](0017-drizzle-orm-on-better-sqlite3.md) | Drizzle ORM on better-sqlite3 | Superseded by [ADR-0026](0026-node-built-in-sqlite-not-drizzle.md) |
| [0018](0018-the-server-holds-the-progress-with-a-retry-queue.md) | The server holds the progress, with a retry queue | Superseded by [ADR-0027](0027-one-save-per-rating-with-a-key-from-the-card.md) |
| [0019](0019-next-js-web-app-next-to-the-hono-api.md) | A Next.js web app next to the Hono API | Superseded by [ADR-0024](0024-run-the-flashcards-as-an-infinitary-panel.md) |
| [0020](0020-daily-backups-on-the-same-disk.md) | Daily backups on the same disk | Superseded by [ADR-0028](0028-one-checked-daily-copy-of-the-ratings-database.md) |
| [0021](0021-one-yaml-file-per-list.md) | One YAML file per list | Accepted |
| [0022](0022-the-last-setting-change-to-arrive-wins.md) | The last setting change to arrive wins | Accepted |
| [0023](0023-three-test-layers-and-checks-on-each-pull-request.md) | Three test layers and checks on each pull request | Superseded by [ADR-0031](0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md) |
| [0024](0024-run-the-flashcards-as-an-infinitary-panel.md) | Run the flashcards as an Infinitary panel | Accepted |
| [0025](0025-no-sync-api-with-one-sqlite-database.md) | No sync API, with one SQLite database on the home server | Accepted |
| [0026](0026-node-built-in-sqlite-not-drizzle.md) | Node's built-in SQLite, not Drizzle on better-sqlite3 | Accepted |
| [0027](0027-one-save-per-rating-with-a-key-from-the-card.md) | One save per rating, with a key from the card | Accepted |
| [0028](0028-one-checked-daily-copy-of-the-ratings-database.md) | One checked daily copy of the ratings database | Accepted |
| [0029](0029-copy-the-panels-code-to-this-repo-with-a-script.md) | Copy the panel's code to this repo with a script | Accepted |
| [0030](0030-the-panel-carries-four-packages-as-files.md) | The panel carries four packages as files | Accepted |
| [0031](0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md) | Tests run on GitHub, and the screen tests run on the home server | Accepted |
| [0032](0032-each-rating-holds-its-deck-first-pattern-pick-and-seconds.md) | Each rating holds its deck, first pattern pick and seconds | Accepted |
| [0033](0033-the-home-server-works-out-each-days-cards.md) | The home server works out each day's cards | Accepted |
