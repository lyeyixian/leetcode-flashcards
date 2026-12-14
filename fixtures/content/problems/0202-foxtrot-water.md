---
number: 202
title: Foxtrot Water
difficulty: Medium
url: https://leetcode.com/problems/foxtrot-water/
pattern: two-pointers
template: opposite ends
source: attempted
ask: The ask of card 202 in one line.
example: "[1,2,3] gives 202"
constraints: "1 <= n <= 10^5"
---

## Pattern

- two-pointers card 202, opposite ends template.
- Key: the key of card 202.

## Clarify

- Clarify point of card 202.

## Brute force

O(n²) for card 202.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 202 repeats work in the brute force.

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

- The invariant of card 202.

## Time and space

- Time O(n) for card 202.

## Variation

Q: What if card 202 changes?

A: The answer of card 202.
