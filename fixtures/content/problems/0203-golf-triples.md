---
number: 203
title: Golf Triples
difficulty: Medium
url: https://leetcode.com/problems/golf-triples/
pattern: two-pointers
template: opposite ends
source: attempted
ask: The ask of card 203 in one line.
example: "[1,2,3] gives 203"
constraints: "1 <= n <= 10^5"
---

## Pattern

- two-pointers card 203, opposite ends template.
- Key: the key of card 203.

## Clarify

- Clarify point of card 203.

## Brute force

O(n²) for card 203.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 203 repeats work in the brute force.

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

- The invariant of card 203.

## Time and space

- Time O(n) for card 203.

## Variation

Q: What if card 203 changes?

A: The answer of card 203.
