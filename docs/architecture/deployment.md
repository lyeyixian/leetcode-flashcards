# Deployment

This page shows where each part runs. Version 1 has one environment: the Personal workspace of the Infinitary app, with the panel server and the ratings database on the home server.

## Deployment: home server

Where does each part run, and what connects the parts?

```mermaid
flowchart TB
    subgraph phone["iPhone, device"]
        app["<b>Infinitary app</b><br/>[Container: iOS app]<br/><small>Shows the Flashcards panel</small>"]:::container
    end

    subgraph laptop["Laptop, device"]
        lapp["<b>Infinitary app</b><br/>[Container: desktop app]<br/><small>Side panel</small>"]:::container
    end

    subgraph server["Home server"]
        panel["<b>Flashcards panel</b><br/>[Container: Personal workspace]<br/><small>Panel server and panel code</small>"]:::container
        db[("<b>Ratings database</b><br/>[Container: SQLite file]<br/><small>~/srv/flashcards/</small>")]:::store
        copy[("<b>Daily copy</b><br/>[Container: SQLite file]<br/><small>~/srv/flashcards/copies/</small>")]:::store
        cards[("<b>Card content</b><br/>[Container: project folder]<br/><small>Follows the merged content</small>")]:::store
    end

    app -- "rating, with its key" --> panel
    lapp -- "rating, with its key" --> panel
    panel -- "reads, writes" --> db
    db -- "copied each day" --> copy
    cards -. "read by" .-> panel

    classDef container fill:#0c2d6b,stroke:#388bfd,color:#e6edf3,rx:8,ry:8
    classDef store fill:#0c2d6b,stroke:#388bfd,color:#e6edf3
```

| Node | Runs | Holds |
|---|---|---|
| iPhone | The Infinitary app, with the Flashcards panel in the Panels tab | Nothing that is kept. The card on screen is lost if the page closes. |
| Laptop | The Infinitary app, with the panel in the side panel | Nothing that is kept |
| Home server | The panel server, from the Personal workspace of Infinitary | The ratings database in `~/srv/flashcards/`, the daily copy in `copies/`, and the project folder of the cards |

## Sequence: a change to the panel or its cards

What happens between a merge to `main` and the new version in the panel? The panel reads the cards again after a merge, and its code is updated by a new copy from the Personal workspace. See [ADR-0029](../adr/0029-copy-the-panels-code-to-this-repo-with-a-script.md) and [ADR-0031](../adr/0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md).

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Yi Xian
    participant GH as GitHub checks
    participant Server as Home server
    participant Panel as Flashcards panel

    Owner->>GH: merges a pull request to main
    GH->>GH: reads every card, checks line length, runs the rules tests
    alt a check fails
        GH-->>Owner: shows the failed check
    else all checks pass
        Server->>Server: the project folder follows main
        Panel->>Server: reads the cards again on the next change
    end
```

## Settings

| Setting | Where it is set | Purpose |
|---|---|---|
| `CARDS` | `places.ts`, held back from GitHub | The folder of the cards on the home server |
| `RATINGS` | `places.ts`, held back from GitHub | The folder of the ratings database, `~/srv/flashcards/` |
| `LEARNED` | `places.ts`, held back from GitHub | The folder of the learning entries, read by the What you learned deck |

## One-time setup

These steps prepare the home server. They are a proposal until the panel is built.

1. Make the folder `~/srv/flashcards/` for your user only, mode 700.
2. Write `places.ts` with the three folders of this server: the cards, the ratings and the learning entries. It is not copied to GitHub.
3. Build the panel in the Personal workspace of Infinitary, and open it in the Panels tab on your iPhone.
4. Add a daily job that writes the daily copy, as [ADR-0028](../adr/0028-one-checked-daily-copy-of-the-ratings-database.md) describes.
