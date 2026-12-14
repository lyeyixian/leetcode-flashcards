# Components

This page shows what happens in the main flows, and how the web app works out the cards of a day. Each container is one simple part, so this page has no level 3 diagram.

## How the web app works out the cards of a day

The web app gets the rating log and the synced state from the Sync API, and calculates each list below in the browser from those and the card content. No list is stored, so two devices show the same cards. These rules are a proposal.

- A day ends at midnight on the clock of the device. Each log entry keeps its time with the UTC offset of the device.
- Due cards: each card whose FSRS due time is before the end of today. A due card stays due until it gets a rating. FSRS runs with its short-term steps off, so each gap is one day or more.
- Again: a card whose last rating today is `Again` comes back at the end of today's queue, after the new cards.
- New cards: the backlog is each card from an attempted problem that has no rating yet. The order of the backlog is fixed by a seeded shuffle of the pattern slots. Inside each pattern, the cards keep the order of `problems` in the pattern file, so the first problems of each pattern come first. Today's new cards are the first cards of the backlog, up to `New cards a day`, less the new cards that got their first rating today. A card from `5 more cards` or `New problem` does not count.
- `5 more cards`: the next 5 cards of the backlog.
- Daily new problem: when the setting is on, the next `New problem` card joins today's queue, until a card with the `daily` kind gets its first rating today.
- `New problem`: the first problem on the lists in this order that has a `source: new` card and no entry in the log: Blind 75, NeetCode 150, NeetCode 250, then the company list in its order. A company with no list file yet shows `Cards on the way` and is skipped.
- Desk list: each problem with an `Again` or `Hard` entry since Monday 00:00 on the clock of the device.
- Pattern quiz: only cards with one or more log entries. A quiz answer does not go in the rating log.

## Sequence: rate a card

What happens when the person rates a card, and what if the request fails?

```mermaid
sequenceDiagram
    autonumber
    actor User as Yi Xian
    participant Browser as Browser
    participant TS as Tailscale Serve
    participant API as Sync API

    User->>Browser: taps a rating
    Browser->>Browser: calculates the next due time, shows the next card
    Browser->>TS: sends the entry, and each entry in the retry queue
    alt no signal, or Tailscale is off
        Browser->>Browser: keeps the entries in the retry queue
    else the request reaches the home server
        TS->>API: forwards with Tailscale-User-Login
        alt the login is not OWNER_LOGIN
            API-->>Browser: 403
            Browser->>Browser: keeps the entries, shows an error
        else the login is OWNER_LOGIN
            API->>API: adds each entry it does not have
            API-->>Browser: done
            Browser->>Browser: empties the retry queue
        end
    end
```
