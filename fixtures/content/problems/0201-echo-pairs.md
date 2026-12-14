---
number: 201
title: Echo Pairs
difficulty: Easy
url: https://leetcode.com/problems/echo-pairs/
pattern: two-pointers
template: opposite ends
source: attempted
ask: The ask of card 201 in one line.
example: "[1,2,3] gives 201"
constraints: "1 <= n <= 10^5"
---

## Pattern

- two-pointers card 201, opposite ends template.
- Key: the key of card 201.

## Clarify

- Clarify point of card 201.

## Brute force

O(n²) for card 201.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 201 repeats work in the brute force.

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

- The invariant of card 201.

## Time and space

- Time O(n) for card 201.

## Variation

Q: What if card 201 changes?

A: The answer of card 201.
