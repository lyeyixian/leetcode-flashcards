---
number: 303
title: Juliet Repeats
difficulty: Hard
url: https://leetcode.com/problems/juliet-repeats/
pattern: sliding-window
template: longest window
source: attempted
ask: The ask of card 303 in one line.
example: "[1,2,3] gives 303"
constraints: "1 <= n <= 10^5"
---

## Pattern

- sliding-window card 303, longest window template.
- Key: the key of card 303.

## Clarify

- Clarify point of card 303.

## Brute force

O(n²) for card 303.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 303 repeats work in the brute force.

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

- The invariant of card 303.

## Time and space

- Time O(n) for card 303.

## Variation

Q: What if card 303 changes?

A: The answer of card 303.
