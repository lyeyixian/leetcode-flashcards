---
number: 302
title: India Shortest
difficulty: Medium
url: https://leetcode.com/problems/india-shortest/
pattern: sliding-window
template: shortest window
source: attempted
ask: The ask of card 302 in one line.
example: "[1,2,3] gives 302"
constraints: "1 <= n <= 10^5"
---

## Pattern

- sliding-window card 302, shortest window template.
- Key: the key of card 302.

## Clarify

- Clarify point of card 302.

## Brute force

O(n²) for card 302.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 302 repeats work in the brute force.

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

- The invariant of card 302.

## Time and space

- Time O(n) for card 302.

## Variation

Q: What if card 302 changes?

A: The answer of card 302.
