---
number: 401
title: Kilo Min Stack
difficulty: Medium
url: https://leetcode.com/problems/kilo-min-stack/
pattern: stack
template: matching
source: attempted
ask: The ask of card 401 in one line.
example: "[1,2,3] gives 401"
constraints: "1 <= n <= 10^5"
---

## Pattern

- stack card 401, matching template.
- Key: the key of card 401.

## Clarify

- Clarify point of card 401.

## Brute force

O(n²) for card 401.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Optimised

```
best = 0
for x in nums:
    while bad(x):
        drop()
    best = max(best, x)
return best
```

## Invariant

- The invariant of card 401.

## Time and space

- Time O(n) for card 401.

## Variation

Q: What if card 401 changes?

A: The answer of card 401.
