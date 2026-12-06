# ADR-0022: The last setting change to arrive wins

**Status:** Accepted (2026-12-06)

## Context

The synced state is the settings, the company list in its order, and the ticks on the desk list. Each item keeps one value. Two devices can change the same item, and a change in the retry queue ([ADR-0018](0018-the-server-holds-the-progress-with-a-retry-queue.md)) can reach the Sync API after a newer change. The owner asked for the simple option.

Options: the change made last wins, by the time of the device; the change that arrives last wins.

## Decision

The Sync API stores each item of the synced state as one row with its key and value. Each change replaces the row. The change that reaches the Sync API last wins.

## Consequences

- A change carries no time, and the Sync API compares nothing.
- A change from the retry queue can replace a newer change from a different device. The owner then sets the item again.
- The rating log does not use this rule. Each rating is its own entry ([ADR-0004](0004-progress-is-a-log-of-every-rating.md)).
- The time of the device lost because it needs a time on each change and a compare in the Sync API.
