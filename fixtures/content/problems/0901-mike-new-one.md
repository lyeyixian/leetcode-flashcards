---
number: 901
title: Mike New One
difficulty: Easy
url: https://leetcode.com/problems/mike-new-one/
pattern: arrays-and-hashing
template: count map
source: new
ask: The ask of card 901 in one line.
example: "[1,2,3] gives 901"
constraints: "1 <= n <= 10^5"
---

## Pattern

- arrays-and-hashing card 901, count map template.
- Key: the key of card 901.

## Clarify

- Clarify point of card 901.

## Brute force

O(n²) for card 901.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 901 repeats work in the brute force.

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

- The invariant of card 901.

## Time and space

- Time O(n) for card 901.

## Variation

Q: What if card 901 changes?

A: The answer of card 901.
