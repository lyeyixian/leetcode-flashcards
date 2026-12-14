---
number: 906
title: Quebec New Six
difficulty: Easy
url: https://leetcode.com/problems/quebec-new-six/
pattern: two-pointers
template: opposite ends
source: new
ask: The ask of card 906 in one line.
example: "[1,2,3] gives 906"
constraints: "1 <= n <= 10^5"
---

## Pattern

- two-pointers card 906, opposite ends template.
- Key: the key of card 906.

## Clarify

- Clarify point of card 906.

## Brute force

O(n²) for card 906.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 906 repeats work in the brute force.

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

- The invariant of card 906.

## Time and space

- Time O(n) for card 906.

## Variation

Q: What if card 906 changes?

A: The answer of card 906.
