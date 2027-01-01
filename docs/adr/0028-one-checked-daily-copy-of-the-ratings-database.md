# ADR-0028: One checked daily copy of the ratings database

**Status:** Accepted (2027-01-01)

## Context

ADR-0020 kept 14 daily copies of the progress database on the same disk. The panel keeps its ratings in one SQLite file (ADR-0025). Ratings are only added, so the newest copy holds every older rating too. The owner chose one copy, not 14 (plan of 28 December 2026, ratings database part). The online backup of the other data on the server is planned in HOS-5, and it will take the copy, not the live file.

Options: one checked daily copy, 14 daily copies, the live file only.

## Decision

Each day the server writes one copy of the ratings database to `~/srv/flashcards/copies/`. The copy is checked before it replaces the last copy. The check passes only if the copy is whole and holds no fewer ratings than the last copy. The online backup takes this copy and never the live file.

## Consequences

- The owner can go back one day, not two weeks.
- The copy holds every rating, because ratings are only added.
- A copy that fails the check does not replace the last copy.
- ADR-0020 is superseded by this record.
- 14 copies lost because the owner chose one. The extra copies would only add files to keep.
