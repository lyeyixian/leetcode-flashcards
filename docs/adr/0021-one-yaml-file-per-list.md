# ADR-0021: One YAML file per list

**Status:** Accepted (2026-12-06)

## Context

New problems come from Blind 75, NeetCode 150, NeetCode 250 and the company list, each in its own order. A list names problems that have no card yet. The card front shows a tag for each list of the problem. `Add company` offers each company on LeetCode. The cards are Markdown files ([ADR-0001](0001-card-content-as-markdown-in-the-repo.md)).

Options: one YAML file per list, a `lists` field in the front matter of each card.

## Decision

Each list is one file in `content/lists/`, such as `blind-75.yaml` or `company-google.yaml`, with the list name and an ordered list of problem numbers. `content/companies.yaml` names each company on LeetCode. The web app reads these files with `gray-matter` and `zod`, and the build fails if a file breaks its schema, or if a card names a pattern that does not exist.

## Consequences

- The order of a list is in one file, so a new load of a list replaces one file.
- A list can name a problem before its card exists. A company with no list file shows `Cards on the way`.
- The tags of a card come from the list files, so a card file does not repeat them.
- A `lists` field on each card lost because it cannot hold the order of a list or a problem with no card.
- To see the lists of one problem, a person must search the list files.
