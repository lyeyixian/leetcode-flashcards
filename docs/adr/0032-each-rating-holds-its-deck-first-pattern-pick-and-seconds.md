# ADR-0032: Each rating holds its deck, first pattern pick and seconds

**Status:** Accepted (2027-01-01)

## Context

ADR-0004 kept each rating as an entry with a random ID, the card, the rating, the time and the device. The owner chose that each rating also saves the pattern picked first and the seconds it took (plan of 28 December 2026, decision 8), and that the timer starts when the card shows (plan of 28 December 2026, decision 9). The owner chose one panel with two decks, so each rating also names its deck, such as `leetcode/20` (plan of 29 December 2026).

Options: keep the entry of ADR-0004 as it was, or add the deck, the pattern and the seconds. The pattern cannot be filled in later, so the choice is made at the tap.

## Decision

Each rating is one row. It holds a random ID, the deck and card, the rating, the time, the device, whether it was one of the 5 more cards, when the server received it, the first pattern picked, and the seconds it took to pick.

## Consequences

- No page uses the pattern or the seconds in version 1.
- The seconds count from the moment the card shows, so time spent looking away counts.
- A saved rating cannot be changed. The first pattern picked stays.
- ADR-0004 changes in part: its description of an entry points here.
