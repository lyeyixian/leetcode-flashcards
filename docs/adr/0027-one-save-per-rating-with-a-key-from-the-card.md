# ADR-0027: One save per rating, with a key from the card

**Status:** Accepted (2026-12-31)

## Context

ADR-0018 kept an unsent rating in a retry queue in the browser, and sent it again when a request worked. The panel of ADR-0024 runs in Infinitary, and the iPhone can close the page with a rating still waiting. A queue cannot survive that. On 28 December 2026 the owner chose that the card stays when a rating is not sent. The owner taps again (plan of 28 December 2026, decision 6).

Options: one key per card, a retry queue in the browser, last tap wins or both taps saved.

## Decision

Each card gets one random key when it shows. Every tap on the card sends the same key with the rating. The server saves a key once. If the same key comes again, the server answers with the rating it already has. A rating that is not sent keeps the card on the screen, with the words Not sent, until the owner taps again.

## Consequences

- No retry queue. A rating that is not sent does not send itself later.
- A second tap after a lost reply does not save twice. The first tap stays, and the panel says so.
- The key is the same kind of key that payment APIs use to make a repeated request safe.
- ADR-0018 is superseded by this record.
- Last tap wins and both-saved lost, because the owner cannot tell which tap was meant, and one card should give one rating.
