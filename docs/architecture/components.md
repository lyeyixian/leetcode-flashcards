# Components

This page shows what happens in the main flows, and how the web app works out the cards of a day. Each container is one simple part, so this page has no level 3 diagram.

## How the web app works out the cards of a day

The web app calculates each list below from the card content, the rating log and the synced state. No list is stored, so two devices with the same log show the same cards. These rules are a proposal.

- A day ends at midnight on the clock of the device. Each log entry keeps its time with the UTC offset of the device.
- Due cards: each card whose FSRS due time is before the end of today. A due card stays due until it gets a rating.
- New cards: the backlog is each card from an attempted problem that has no rating yet. The order of the backlog is fixed by a seeded shuffle that puts the first problems of each pattern first. Today's new cards are the first cards of the backlog, up to `New cards a day`, less the new cards that got their first rating today. A card from `5 more cards` or `New problem` does not count.
- `5 more cards`: the next 5 cards of the backlog.
- `New problem`: the first problem on the lists in this order that has no card in the log: Blind 75, NeetCode 150, NeetCode 250, then the company list in its order. A company with no list file yet shows `Cards on the way` and is skipped.
- Desk list: each problem with an `Again` or `Hard` entry since Monday 00:00 on the clock of the device.
- Pattern quiz: only cards with one or more log entries. A quiz answer does not go in the rating log.

## Sequence: rate a card

What happens when the person rates a card, with or without a signal?

```mermaid
sequenceDiagram
    autonumber
    actor User as Yi Xian
    participant App as Web app
    participant Local as Device store
    participant TS as Tailscale Serve
    participant API as Sync API

    User->>App: taps a rating
    App->>Local: adds a log entry, not synced
    App-->>User: shows the next card
    App->>TS: sends the entries that are not synced
    alt no signal, or Tailscale is off
        App->>App: keeps the entries, tries again later
    else the request reaches the home server
        TS->>API: forwards with Tailscale-User-Login
        alt the login is not OWNER_LOGIN
            API-->>App: 403
            App->>App: keeps the entries, shows a sync error
        else the login is OWNER_LOGIN
            API->>API: adds the entries it does not have
            API-->>App: entries from the other devices
            App->>Local: marks the sent entries as synced, adds the new entries
            App->>App: calculates the state of each card again
        end
    end
```
