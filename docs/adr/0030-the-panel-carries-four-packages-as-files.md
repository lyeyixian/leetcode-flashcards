# ADR-0030: The panel carries four packages as files

**Status:** Accepted (2027-01-01)

## Context

A panel cannot install packages, so its code carries each one as a file (plan of 28 December 2026, choice 19). The panel uses four: ts-fsrs 6.0.1 for the day each card comes back, yaml 2.9.1 for the lists and the top part of each card file, marked 18.4.1 for a card's text, and zod 4.6.7 to check that no card has a missing part. The other way was to write our own code for each part.

Options: the four packages as files with their licence texts, our own code for each part.

## Decision

The panel carries each of the four packages as one file in its own folder. Each file has its licence text in a `licences/` folder beside it. The panel uses no other package.

## Consequences

- Nothing tells the project when a package has a new version. A crewmate checks by hand and replaces the file.
- Our own code lost, because it adds code to test, and a mistake in the schedule would be hard to notice.
