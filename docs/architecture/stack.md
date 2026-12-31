# Stack

The frameworks and libraries, each with its job. A row marked "Proposed" is not agreed yet.

| Layer | Choice | Job | Status |
|---|---|---|---|
| Language | TypeScript | The panel, its server and its tests | [ADR-0024](../adr/0024-run-the-flashcards-as-an-infinitary-panel.md) |
| Panel host | Infinitary, Personal workspace | Draws the panel on the iPhone and the laptop, and runs the panel server | [ADR-0024](../adr/0024-run-the-flashcards-as-an-infinitary-panel.md) |
| Content format | Markdown with YAML front matter, and YAML list files | Problem cards, pattern pages and lists | [ADR-0001](../adr/0001-card-content-as-markdown-in-the-repo.md), [ADR-0021](../adr/0021-one-yaml-file-per-list.md) |
| Content reader | `yaml` and `zod`, shipped as files | Reads the lists and the front matter, and checks that no card has a missing part | [ADR-0021](../adr/0021-one-yaml-file-per-list.md), [ADR-0030](../adr/0030-the-panel-carries-four-packages-as-files.md) |
| Card text | `marked`, shipped as a file | Turns a card's text into bullets and code | [ADR-0030](../adr/0030-the-panel-carries-four-packages-as-files.md) |
| Scheduler | `ts-fsrs`, shipped as a file | Calculates the day each card comes back | [ADR-0002](../adr/0002-fsrs-schedules-the-reviews.md), [ADR-0030](../adr/0030-the-panel-carries-four-packages-as-files.md) |
| Ratings database | SQLite, through Node's built-in module `node:sqlite` | One row for each rating, and the daily copy | [ADR-0025](../adr/0025-no-sync-api-with-one-sqlite-database.md), [ADR-0026](../adr/0026-node-built-in-sqlite-not-drizzle.md) |
| Daily copy | `VACUUM INTO`, checked before it replaces the last | A checked copy of the ratings database each day | [ADR-0028](../adr/0028-one-checked-daily-copy-of-the-ratings-database.md) |
| Code copy | A Python script | Copies the panel's code to this repo, and stops on a private name | [ADR-0029](../adr/0029-copy-the-panels-code-to-this-repo-with-a-script.md) |
| Tests | `node --test` | The rules tests on GitHub, and the screen tests on the home server | [ADR-0031](../adr/0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md) |
| Checks | GitHub, on each pull request | Reads every card, checks the line length of 45 characters, and runs the rules tests | [ADR-0031](../adr/0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md) |
