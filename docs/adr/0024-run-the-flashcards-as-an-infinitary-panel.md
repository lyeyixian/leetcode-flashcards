# ADR-0024: Run the flashcards as an Infinitary panel

**Status:** Accepted (2026-12-30)

## Context

ADR-0007, ADR-0011 and ADR-0019 planned a website. It needed a home server to host it, a container image to ship it and a Next.js web app to draw it. On 28 December 2026 the owner chose a panel in Infinitary in place of the website. The panel keeps the cards, the schedule and the pattern rules. It needs no separate site.

Options: a website on the home server, a website on a hosting service, a panel in Infinitary.

## Decision

The flashcards are an Infinitary panel. It shows in the Panels tab of the iPhone app and in the side panel of the laptop app. The project runs no website, no container image and no web framework.

## Consequences

- No site to host, update or sign in to. The owner has no pages to keep running.
- The panel uses the colours of the owner's Infinitary theme.
- The panel needs the Infinitary app. The website needed only a browser.
- Lost against the website: a rating sent later (ADR-0027), the tap on a title that opens LeetCode, and the panel's own icon.
- ADR-0007, ADR-0011 and ADR-0019 are superseded by this record.
