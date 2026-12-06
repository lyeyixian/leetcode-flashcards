# ADR-0013: Tune the FSRS weights after version 1

**Status:** Accepted (2026-12-06)

## Context

FSRS ([ADR-0002](0002-fsrs-schedules-the-reviews.md)) can fit its weights to the ratings of one person. The optimizer, `@open-spaced-repetition/binding`, is a native Rust module for Node.js, so it can run in the Sync API but not on the iPhone. The fit needs several hundred reviews at the least, and about 1,000 to be reliable. At 20 to 30 reviews a day, that is one to two months of use.

Options: build the tuning in version 1 and start it on its own, build it later, build it in version 1 behind a manual button.

## Decision

Version 1 schedules with the default FSRS weights and has no tuning. The tuning job comes in a later version, after the rating log holds enough reviews to test it.

## Consequences

- The server image of version 1 has no native module.
- The rating log keeps every rating ([ADR-0004](0004-progress-is-a-log-of-every-rating.md)), so the later job can use all the ratings from day one.
- The tuning can be tested on real ratings before it changes a due date.
- For the first months, the schedule does not adapt to the memory of the owner.
