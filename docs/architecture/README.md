# Architecture

These pages show how the LeetCode flashcards are built. They describe version 1, the Flashcards panel in the [feature spec](../features/README.md). The reasons for each choice are in the [ADRs](../adr/README.md).

| Page | What it shows |
|---|---|
| This page | C4 level 1 and 2: the system and its containers |
| [Components](components.md) | How the cards of a day are worked out, and the rating flow |
| [Deployment](deployment.md) | Where each part runs, how a change reaches the panel, and the settings |
| [Stack](stack.md) | The frameworks and libraries, each with its job |

## Level 1: system context

Who uses the flashcards, and which outside systems does the panel depend on?

```mermaid
flowchart TB
    user(["<b>Yi Xian</b><br/>[Person]<br/><small>Practises on the commute</small>"]):::person
    system["<b>LeetCode flashcards</b><br/>[Software system]<br/><small>Daily cards, schedule, patterns</small>"]:::system
    infinitary["<b>Infinitary</b><br/>[External: app]<br/><small>iPhone and laptop, shows the panel</small>"]:::external
    github["<b>GitHub</b><br/>[External: git host]<br/><small>Cards and a copy of the code</small>"]:::external

    user -- "rates cards, in the Panels tab" --> infinitary
    infinitary -- "shows the panel" --> system
    github -- "cards merge into the server folder" --> system

    classDef person fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef system fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef container fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef store fill:#0c2d6b,stroke:#388bfd,color:#e6edf3
    classDef external fill:#21262d,stroke:#8b949e,color:#c9d1d9,stroke-dasharray:4 3,rx:8,ry:8
```

| Element | Kind | Job |
|---|---|---|
| Yi Xian | Person | The only user. Practises on an iPhone, and sometimes on a laptop. |
| LeetCode flashcards | This system | The panel: the daily session, the flashcard, list tags and the decision tree. It keeps every rating. |
| Infinitary | Outside system | Shows the panel in the Panels tab of the iPhone app and in the laptop's side panel. See [ADR-0024](../adr/0024-run-the-flashcards-as-an-infinitary-panel.md). |
| GitHub | Outside system | Holds a public copy of the code and the cards. Its checks run on each pull request. See [ADR-0029](../adr/0029-copy-the-panels-code-to-this-repo-with-a-script.md) and [ADR-0031](../adr/0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md). |

## Level 2: containers

Which parts make up the flashcards, and how do they talk?

```mermaid
flowchart TB
    user(["<b>Yi Xian</b><br/>[Person]<br/><small>Practises on the commute</small>"]):::person

    subgraph system["LeetCode flashcards"]
        panel["<b>Flashcards panel</b><br/>[Container: Node.js, TypeScript]<br/><small>Draws the cards, sends each rating</small>"]:::container
        server["<b>Panel server</b><br/>[Container: Node.js]<br/><small>Works out the day, saves each rating</small>"]:::container
        db[("<b>Ratings database</b><br/>[Container: SQLite file]<br/><small>One row for each rating</small>")]:::store
        copy[("<b>Daily copy</b><br/>[Container: SQLite file]<br/><small>Checked copy, one per day</small>")]:::store
        cards[("<b>Card content</b><br/>[Container: Markdown and YAML]<br/><small>Cards, patterns, lists</small>")]:::store
    end

    user -- "taps, in Infinitary" --> panel
    panel -- "rating, with a key" --> server
    server -- "reads, writes" --> db
    db -- "copied each day" --> copy
    cards -. "read by" .-> server

    classDef person fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef system fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef container fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef store fill:#0c2d6b,stroke:#388bfd,color:#e6edf3
```

| Container | Technology | Job |
|---|---|---|
| Flashcards panel | Node.js, TypeScript, drawn by Infinitary | Shows the cards, the steps and the tree. Sends each rating with its key, and keeps the card on screen when a rating is not sent. See [ADR-0027](../adr/0027-one-save-per-rating-with-a-key-from-the-card.md). |
| Panel server | Node.js, with the packages of [ADR-0030](../adr/0030-the-panel-carries-four-packages-as-files.md) | Works out each day's cards with the scheduler, and saves each rating once. See [ADR-0033](../adr/0033-the-home-server-works-out-each-days-cards.md). |
| Ratings database | One SQLite file, through Node's built-in module | One row for each rating, with its deck, card, rating, time, device, first pattern pick and seconds. Rows are only added. See [ADR-0025](../adr/0025-no-sync-api-with-one-sqlite-database.md), [ADR-0026](../adr/0026-node-built-in-sqlite-not-drizzle.md) and [ADR-0032](../adr/0032-each-rating-holds-its-deck-first-pattern-pick-and-seconds.md). |
| Daily copy | One SQLite file, made each day | A checked copy of the ratings database. It replaces the last copy only if it passes. See [ADR-0028](../adr/0028-one-checked-daily-copy-of-the-ratings-database.md). |
| Card content | Markdown and YAML files in the project's folder on the server | The problem cards, the pattern pages and the lists. The panel reads them again after a change is merged. See [ADR-0001](../adr/0001-card-content-as-markdown-in-the-repo.md) and [ADR-0021](../adr/0021-one-yaml-file-per-list.md). |

The ratings database holds no cards. The cards stay in the project, and the panel reads them from there.

## What stays out of this repo

- The ratings. The repo is public, so the ratings live only in the ratings database on the home server.
- The three private folder names of the panel. They are in `places.ts`, which is not copied to GitHub. See [ADR-0029](../adr/0029-copy-the-panels-code-to-this-repo-with-a-script.md).

## Later steps

1. Version 1: the Flashcards panel with the daily session, the flashcard, list tags and the decision tree.
2. Later parts, each with its own spec: the pattern quiz, the desk list, new problems, company lists and the patterns page.
