---
number: 103
title: Charlie Prefix
difficulty: Medium
url: https://leetcode.com/problems/charlie-prefix/
pattern: arrays-and-hashing
template: prefix sum
source: attempted
ask: The ask of card 103 in one line.
example: "[1,2,3] gives 103"
constraints: "1 <= n <= 10^5"
---

## Pattern

- arrays-and-hashing card 103, prefix sum template.
- Key: the key of card 103.

## Clarify

- Clarify point of card 103.

## Brute force

O(n²) for card 103.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 103 repeats work in the brute force.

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

- The invariant of card 103.

## Time and space

- Time O(n) for card 103.

## Variation

Q: What if card 103 changes?

A: The answer of card 103.
