# Components

This page shows what happens in the main flows of the panel, and how the panel server works out the cards of a day. Each container is one simple part, so this page has no level 3 diagram.

## How the panel server works out the cards of a day

The panel server reads the ratings and the card content, and works out each list below. The panel asks for the day's cards when the person taps Start, and it draws what the server sends. Two phones show the same cards, because the server holds the ratings. These rules are the design of the plan of 28 December 2026, version 1.

- A day ends at midnight on the clock of the phone. The phone sends its time zone with each request.
- Due cards: each card whose due time is before the end of today. A due card stays due until it gets a rating.
- New cards: the backlog is each card from an attempted problem that has no rating yet. Today's new cards are the first cards of the backlog, up to the number set on the first screen, from 1 to 20, less the new cards that got their first rating today.
- `5 more cards`: the next 5 cards of the backlog.
- Each deck has its own start line on the first screen, with its due count and new count.

## Sequence: rate a card

What happens when the person rates a card, and what if the rating does not reach the server? See [ADR-0027](../adr/0027-one-save-per-rating-with-a-key-from-the-card.md).

```mermaid
sequenceDiagram
    autonumber
    actor User as Yi Xian
    participant Panel as Flashcards panel
    participant Server as Panel server
    participant DB as Ratings database

    User->>Panel: taps a rating
    Panel->>Server: sends the rating with the card's key
    alt the rating reaches the server
        Server->>DB: saves the key once
        Server-->>Panel: saved
        Panel->>Panel: shows the next card
    else no answer, or the signal dropped
        Panel->>Panel: keeps the card, shows Not sent
        User->>Panel: taps the same rating again
        Panel->>Server: sends the same key
        Server->>DB: saves the key once, or answers with the saved rating
        Server-->>Panel: saved
    end
```
