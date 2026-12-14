# Test fixtures

`content/` is made-up content for the tests ([ADR-0023](../docs/adr/0023-three-test-layers-and-checks-on-each-pull-request.md)). It has the same format as `content/` at the repo root, and it holds a case for each acceptance criterion:

- 12 attempted cards in 4 patterns, so a test can finish the 5 new cards of a day and tap `5 more cards`.
- Bit manipulation has no problems, for `No problems yet`.
- Card 401 has no Bottleneck step. Card 101 has a middle step in Optimised.
- 5 new cards on the lists. Problem 906 is only on the Google list, and 904 is on Google and Stripe. Problem 905 is on the Google list with no card.
- Amazon has a list file but is not in the default company list. Jane Street, Supabase and TikTok have no list file, so they show `Cards on the way`.
- There is no NeetCode 250 file, so New problem skips that list.
