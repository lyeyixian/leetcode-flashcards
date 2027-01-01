# ADR-0031: Tests run on GitHub, and the screen tests run on the home server

**Status:** Accepted (2027-01-01)

## Context

The rules of the panel are tested with made-up ratings and the real cards. The screen tests use the iPhone app's own page code, which cannot go on GitHub, so they run only on the home server (plan of 28 December 2026, choice 22). Each card must pass a check before a pull request merges (plan of 28 December 2026, choice 23). ADR-0023 set three test layers and checks on each pull request, for the website.

Options: rules tests on GitHub and screen tests on the home server, everything on the home server, a crewmate who checks each change by hand.

## Decision

The rules tests in `flashcards/tests/` run on GitHub. The screen tests run only on the home server. Before a pull request merges, GitHub reads every card, checks that each code line is 45 characters or fewer, and runs the rules tests. Each test that starts a helper process stops that helper.

## Consequences

- GitHub cannot catch a broken screen, because the screen tests stay on the home server.
- A bad card cannot reach the panel by accident, because the check runs before the merge.
- A crewmate's check by hand lost, because a reminder does not catch every bad card.
- ADR-0023 is superseded by this record.
