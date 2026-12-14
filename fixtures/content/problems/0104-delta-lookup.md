---
number: 104
title: Delta Lookup
difficulty: Easy
url: https://leetcode.com/problems/delta-lookup/
pattern: arrays-and-hashing
template: count map
source: attempted
ask: The ask of card 104 in one line.
example: "[1,2,3] gives 104"
constraints: "1 <= n <= 10^5"
---

## Pattern

- arrays-and-hashing card 104, count map template.
- Key: the key of card 104.

## Clarify

- Clarify point of card 104.

## Brute force

O(n²) for card 104.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 104 repeats work in the brute force.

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

- The invariant of card 104.

## Time and space

- Time O(n) for card 104.

## Variation

Q: What if card 104 changes?

A: The answer of card 104.
