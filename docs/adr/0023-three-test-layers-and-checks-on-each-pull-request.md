# ADR-0023: Three test layers and checks on each pull request

**Status:** Superseded by [ADR-0031](0031-tests-run-on-github-and-the-screen-tests-run-on-the-home-server.md) (2027-01-01)

## Context

The feature spec has numbered acceptance criteria in Given, When, Then form, and most are about what the person sees on an iPhone. Agents will write much of the code and need a clear signal that a feature is done. The owner's job search app uses three test layers and a check on each pull request, and the owner wants the same here.

Options: the same as the job search app, unit and API tests only.

## Decision

The tests have three layers, against the made-up content in `fixtures/content/` and a new SQLite file for each test run.

1. Vitest unit tests for the scheduler, the cards of a day and the content reader.
2. Vitest API tests that run each route in-process and check the response against its schema.
3. Playwright tests, one for each acceptance criterion, at an iPhone size and a desktop size. A test carries the name of its feature file and the number of its criterion.

A GitHub Actions workflow runs on each pull request: Biome lint and the type check, the Vitest tests, the Playwright tests and the image build. All must pass before a merge.

## Consequences

- A feature is done when the tests for its criteria pass.
- A criterion with no test is easy to find, because the test names match the spec.
- A change to a criterion in the spec changes its test in the same pull request.
- The fixture content must hold a case for each criterion, such as a pattern with no problems.
- Unit and API tests only lost because the pages would need checks by hand.
- Browser tests make the pull request checks slower.
