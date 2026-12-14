---
number: 903
title: Oscar New Three
difficulty: Medium
url: https://leetcode.com/problems/oscar-new-three/
pattern: sliding-window
template: longest window
source: new
ask: The ask of card 903 in one line.
example: "[1,2,3] gives 903"
constraints: "1 <= n <= 10^5"
---

## Pattern

- sliding-window card 903, longest window template.
- Key: the key of card 903.

## Clarify

- Clarify point of card 903.

## Brute force

O(n²) for card 903.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 903 repeats work in the brute force.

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

- The invariant of card 903.

## Time and space

- Time O(n) for card 903.

## Variation

Q: What if card 903 changes?

A: The answer of card 903.
