---
number: 902
title: November New Two
difficulty: Medium
url: https://leetcode.com/problems/november-new-two/
pattern: two-pointers
template: opposite ends
source: new
ask: The ask of card 902 in one line.
example: "[1,2,3] gives 902"
constraints: "1 <= n <= 10^5"
---

## Pattern

- two-pointers card 902, opposite ends template.
- Key: the key of card 902.

## Clarify

- Clarify point of card 902.

## Brute force

O(n²) for card 902.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 902 repeats work in the brute force.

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

- The invariant of card 902.

## Time and space

- Time O(n) for card 902.

## Variation

Q: What if card 902 changes?

A: The answer of card 902.
