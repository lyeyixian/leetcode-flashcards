# ADR-0033: The home server works out each day's cards

**Status:** Accepted (2027-01-01)

## Context

ADR-0004 let the web app work out the state of each card from the log. The panel runs in Infinitary, and the owner chose that the home server works out today's cards, so the iPhone and the laptop always agree (plan of 28 December 2026, choice 6). The other way was the page on the phone, which record 0004 described. The owner accepted that a session needs a signal (plan of 28 December 2026, decision 6).

Options: the home server, the page on the phone.

## Decision

The home server works out each day's cards from the ratings, with the scheduler of ADR-0002. When the owner taps Start, the panel loads that day's cards. The phone works out nothing.

## Consequences

- The iPhone and the laptop always show the same cards.
- A session needs a signal. The owner accepted this.
- ADR-0004 keeps its log as the data model. The web app no longer works out the state of each card.
