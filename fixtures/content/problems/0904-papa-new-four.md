---
number: 904
title: Papa New Four
difficulty: Hard
url: https://leetcode.com/problems/papa-new-four/
pattern: stack
template: matching
source: new
ask: The ask of card 904 in one line.
example: "[1,2,3] gives 904"
constraints: "1 <= n <= 10^5"
---

## Pattern

- stack card 904, matching template.
- Key: the key of card 904.

## Clarify

- Clarify point of card 904.

## Brute force

O(n²) for card 904.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 904 repeats work in the brute force.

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

- The invariant of card 904.

## Time and space

- Time O(n) for card 904.

## Variation

Q: What if card 904 changes?

A: The answer of card 904.
