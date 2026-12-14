---
number: 101
title: Alpha Count
difficulty: Easy
url: https://leetcode.com/problems/alpha-count/
pattern: arrays-and-hashing
template: count map
source: attempted
ask: The ask of card 101 in one line.
example: "[1,2,3] gives 101"
constraints: "1 <= n <= 10^5"
---

## Pattern

- arrays-and-hashing card 101, count map template.
- Key: the key of card 101.

## Clarify

- Clarify point of card 101.

## Brute force

O(n²) for card 101.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 101 repeats work in the brute force.

## Optimised

- Middle step: sort first, O(n log n).

```
best = 0
for x in nums:
    while bad(x):
        drop()
    best = max(best, x)
return best
```

## Invariant

- The invariant of card 101.

## Time and space

- Time O(n) for card 101.

## Variation

Q: What if card 101 changes?

A: The answer of card 101.
