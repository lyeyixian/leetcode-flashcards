---
number: 102
title: Bravo Groups
difficulty: Medium
url: https://leetcode.com/problems/bravo-groups/
pattern: arrays-and-hashing
template: count map
source: attempted
ask: The ask of card 102 in one line.
example: "[1,2,3] gives 102"
constraints: "1 <= n <= 10^5"
---

## Pattern

- arrays-and-hashing card 102, count map template.
- Key: the key of card 102.

## Clarify

- Clarify point of card 102.

## Brute force

O(n²) for card 102.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 102 repeats work in the brute force.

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

- The invariant of card 102.

## Time and space

- Time O(n) for card 102.

## Variation

Q: What if card 102 changes?

A: The answer of card 102.
