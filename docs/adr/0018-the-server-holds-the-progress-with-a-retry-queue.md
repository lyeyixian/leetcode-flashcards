# ADR-0018: The server holds the progress, with a retry queue

**Status:** Superseded by [ADR-0027](0027-one-save-per-rating-with-a-key-from-the-card.md) (2026-12-31)

## Context

The owner said on 6 Dec 2026 that the site does not need to work offline, because the phone has a signal most of the time. [ADR-0004](0004-progress-is-a-log-of-every-rating.md) kept a full copy of the rating log on each device and merged the copies, only so that a session could run with no signal. A signal can still drop for a short time, for example in a tunnel.

Options: the server holds the progress with a retry queue, keep each device a full copy (offline first).

## Decision

The Sync API holds the rating log and the synced state. Each page gets its data from the API. When the web app sends a rating and the request fails, the web app keeps the entry in a retry queue in `localStorage` and sends it again when a request next works. Each entry keeps its random ID, so the API adds an entry that it already has only one time.

## Consequences

- The web app has no device store, no IndexedDB and no merge logic.
- A page needs a signal and Tailscale on. With no connection, a page shows an error.
- A rating that fails to send is not lost while the browser keeps its `localStorage`.
- A device no longer holds the full log, so a device cannot rebuild the server. This replaces the rebuild part of [ADR-0012](0012-back-up-on-the-server-and-rebuild-from-a-device.md).
- This replaces the part of ADR-0004 that saves each entry on the device first. The log as the data model stays.
- Offline first lost because the owner does not need it, and it costs the most code.
