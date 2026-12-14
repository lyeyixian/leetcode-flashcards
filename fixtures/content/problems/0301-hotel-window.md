---
number: 301
title: Hotel Window
difficulty: Medium
url: https://leetcode.com/problems/hotel-window/
pattern: sliding-window
template: longest window
source: attempted
ask: The ask of card 301 in one line.
example: "[1,2,3] gives 301"
constraints: "1 <= n <= 10^5"
---

## Pattern

- sliding-window card 301, longest window template.
- Key: the key of card 301.

## Clarify

- Clarify point of card 301.

## Brute force

O(n²) for card 301.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 301 repeats work in the brute force.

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

- The invariant of card 301.

## Time and space

- Time O(n) for card 301.

## Variation

Q: What if card 301 changes?

A: The answer of card 301.
