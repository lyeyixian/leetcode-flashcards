# Architecture

These pages show how the LeetCode flashcards site is built. They describe version 1, the site in the [feature spec](../features/README.md). The reasons for each choice are in the [ADRs](../adr/README.md).

| Page | What it shows |
|---|---|
| This page | C4 level 1 and 2: the system and its containers |
| [Components](components.md) | How the cards of a day are worked out, and the rating flow |
| [Deployment](deployment.md) | Where each part runs, how a release reaches the home server, and the settings |
| [Stack](stack.md) | The frameworks and libraries, each with its job |

## Level 1: system context

Who uses the site, and which outside systems does it depend on?

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"system-ui, sans-serif","fontSize":"14px","lineColor":"#8b949e","clusterBkg":"#161b22","clusterBorder":"#30363d","edgeLabelBackground":"#0d1117","primaryTextColor":"#e6edf3","titleColor":"#e6edf3"},"flowchart":{"curve":"linear","nodeSpacing":40,"rankSpacing":50}}}%%
flowchart TB
    user(["<b>Yi Xian</b><br/>[Person]<br/><small>Practises on the commute</small>"]):::person
    system["<b>LeetCode flashcards</b><br/>[Software system]<br/><small>Cards, schedule, patterns</small>"]:::system
    leetcode["<b>LeetCode</b><br/>[External: website]<br/><small>Full problem pages</small>"]:::external
    ts["<b>Tailscale Serve</b><br/>[External: Tailscale]<br/><small>HTTPS, owner identity</small>"]:::external

    user -- "practises, HTTPS" --> ts
    ts -- "forwards" --> system
    user -- "opens a problem" --> leetcode

    classDef person fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef system fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef container fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef component fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef store fill:#0c2d6b,stroke:#388bfd,color:#e6edf3
    classDef external fill:#21262d,stroke:#8b949e,color:#c9d1d9,stroke-dasharray:4 3,rx:8,ry:8
```

| Element | Kind | Job |
|---|---|---|
| Yi Xian | Person | The only user. Practises cards on an iPhone, and sometimes on a laptop. |
| LeetCode flashcards | This system | Shows the cards and the pattern pages, schedules the reviews, and keeps the progress the same on all devices. |
| Tailscale Serve | Outside system | Gives the site an HTTPS address on the tailnet, and tells the site which Tailscale account sent each request. See [ADR-0009](../adr/0009-reach-the-home-server-through-tailscale-serve.md). |
| LeetCode | Outside system | Shows the full problem. The site only links to it. |

## Level 2: containers

Which parts make up the site, and how do they talk?

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"system-ui, sans-serif","fontSize":"14px","lineColor":"#8b949e","clusterBkg":"#161b22","clusterBorder":"#30363d","edgeLabelBackground":"#0d1117","primaryTextColor":"#e6edf3","titleColor":"#e6edf3"},"flowchart":{"curve":"linear","nodeSpacing":40,"rankSpacing":50}}}%%
flowchart TB
    user(["<b>Yi Xian</b><br/>[Person]<br/><small>Practises on the commute</small>"]):::person

    subgraph system["LeetCode flashcards"]
        browser["<b>Browser</b><br/>[Container: Safari]<br/><small>Pages and retry queue</small>"]:::container
        web["<b>Web app</b><br/>[Container: Next.js]<br/><small>Renders all pages</small>"]:::container
        content[("<b>Card content</b><br/>[Container: Markdown]<br/><small>Cards, patterns, lists</small>")]:::store
        api["<b>Sync API</b><br/>[Container: Hono]<br/><small>Rating log, synced state</small>"]:::container
        db[("<b>Progress database</b><br/>[Container: SQLite]<br/><small>Rating log of all devices</small>")]:::store
    end

    ts["<b>Tailscale Serve</b><br/>[External: Tailscale]<br/><small>HTTPS, owner identity</small>"]:::external

    user -- "taps" --> browser
    browser -- "HTTPS" --> ts
    ts -- "pages, HTTP" --> web
    ts -- "/api, HTTP" --> api
    content -. "read by" .-> web
    api -- "reads, writes" --> db

    classDef person fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef system fill:#1f6feb,stroke:#58a6ff,color:#ffffff,rx:8,ry:8
    classDef container fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef component fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef store fill:#0c2d6b,stroke:#388bfd,color:#e6edf3
    classDef external fill:#21262d,stroke:#8b949e,color:#c9d1d9,stroke-dasharray:4 3,rx:8,ry:8
```

| Container | Technology | Job |
|---|---|---|
| Browser | Safari on the iPhone, or a laptop browser | Shows the pages, sends each rating to the Sync API, and keeps a rating that failed to send in a retry queue in `localStorage`. See [ADR-0018](../adr/0018-the-server-holds-the-progress-with-a-retry-queue.md). |
| Web app | Next.js with the App Router, TypeScript | Renders all pages, and runs the practice session, the pattern quiz and the scheduling in the browser. See [ADR-0019](../adr/0019-next-js-web-app-next-to-the-hono-api.md). |
| Card content | Markdown and YAML files in `content/` | Holds the problem cards, the pattern pages and the lists. A list file gives the problems of Blind 75, a NeetCode list or one company, in order. One more file names all the companies on LeetCode, for `Add company`. See [ADR-0001](../adr/0001-card-content-as-markdown-in-the-repo.md) and [ADR-0021](../adr/0021-one-yaml-file-per-list.md). |
| Sync API | Hono on Node.js, TypeScript | Adds new log entries, returns the log and the synced state, and serves the API docs at `/api/docs`. It accepts only requests from the owner. See [ADR-0008](../adr/0008-a-small-sync-api-with-sqlite-on-the-home-server.md), [ADR-0010](../adr/0010-the-api-trusts-the-tailscale-identity-of-the-owner.md) and [ADR-0015](../adr/0015-hono-for-the-sync-api.md). |
| Progress database | One SQLite file, through Drizzle ORM | Holds the rating log and the synced state of all devices. See [ADR-0017](../adr/0017-drizzle-orm-on-better-sqlite3.md). |

The synced state is the settings, the company list in its order, and the ticks on the desk list. Each item keeps one value, and the change that reaches the Sync API last wins. See [ADR-0022](../adr/0022-the-last-setting-change-to-arrive-wins.md).

Tailscale Serve sends `/api` to the Sync API and each other path to the web app, on one address. The browser calls the Sync API directly, so each API request carries the `Tailscale-User-Login` header. This routing is a proposal.

## What stays out of this repo

- The progress data. The repo is public, so the ratings live only in the progress database.
- The Tailscale login of the owner. The `OWNER_LOGIN` setting holds it on the home server.

## Later steps

1. Version 1: the site in the feature spec, on the home server, with the default FSRS weights.
2. A weekly job in the Sync API fits the FSRS weights to the rating log with `@open-spaced-repetition/binding`, after about 1,000 reviews. See [ADR-0013](../adr/0013-tune-the-fsrs-weights-after-version-1.md).
