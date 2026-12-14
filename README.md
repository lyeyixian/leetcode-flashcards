# leetcode-flashcards

Mobile flashcards for practising LeetCode patterns on the go, with spaced repetition and per-pattern templates. The [feature spec](docs/features/README.md) says what the site does. The [architecture](docs/architecture/README.md) and the [ADRs](docs/adr/README.md) say how it is built.

## Repo layout

| Folder | Contents |
|---|---|
| `content/` | The card content. One Markdown file per pattern and per problem, one YAML file per list, the companies and the decision tree |
| `web/` | The Next.js web app, its unit tests in `test/` and its browser tests in `e2e/` |
| `api/` | The Hono Sync API on SQLite, and its tests |
| `shared/` | The API routes and schemas that the web app and the API both use |
| `fixtures/content/` | Made-up content for the tests |
| `deploy/` | The Compose file and the timers for the home server. See [deploy/README.md](deploy/README.md) |

## Run the site on your computer

You need Node.js 24 or newer and pnpm 10. `.nvmrc` names Node 24, the version that CI and the images use. ts-fsrs needs Node 24, so `pnpm install` stops with an engine error on an older Node.

1. Install the packages:

   ```sh
   pnpm install
   ```

2. Start the API and the web app:

   ```sh
   pnpm dev
   ```

3. Open <http://localhost:3000>.

`pnpm dev` has no Tailscale Serve in front, so the API sets `DEV_LOGIN=dev@example.com`. A request with no Tailscale login then counts as the owner. A production build ignores `DEV_LOGIN`. To see the `403` page, run `DEV_LOGIN= pnpm dev`.

To stop both apps, press Ctrl+C. pnpm 10 then prints one `ELIFECYCLE Command failed.` line, because pnpm 10 always exits with code 130 on Ctrl+C. The apps stopped correctly. To get no error line, run `node scripts/dev.mjs` instead of `pnpm dev`.

The progress of `pnpm dev` is in `api/dev.db`. To start again, delete that file.

## Checks

| Command | What it does |
|---|---|
| `pnpm lint` | Biome lint and format check |
| `pnpm format` | Biome fixes the format |
| `pnpm typecheck` | TypeScript in each workspace |
| `pnpm test` | Vitest unit tests and API tests |
| `pnpm e2e` | Playwright tests, one for each acceptance criterion, at an iPhone size and a desktop size |

Each pull request runs these checks and builds the two images. Each merge to `main` pushes the images to GHCR, and the home server pulls them within 15 minutes.

## Change the content

- A card is a Markdown file in `content/problems/`. The steps are `##` sections in the order of the [flashcard spec](docs/features/flashcard.md). Bottleneck is optional.
- `source: attempted` marks a problem that you did before. `source: new` marks a card for `New problem`.
- `tree_path` is optional. Set it when the right answers through `content/decision-tree.yaml` for a problem are not the shortest path to its pattern.
- A list is a YAML file in `content/lists/`. A company list is `company-<id>.yaml`, and the company must be in `content/companies.yaml`.

The build fails if a file breaks the format. To check the content, run `pnpm test`.
