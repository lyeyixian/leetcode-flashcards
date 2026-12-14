---
number: 402
title: Lima Brackets
difficulty: Easy
url: https://leetcode.com/problems/lima-brackets/
pattern: stack
template: matching
source: attempted
ask: The ask of card 402 in one line.
example: "[1,2,3] gives 402"
constraints: "1 <= n <= 10^5"
---

## Pattern

- stack card 402, matching template.
- Key: the key of card 402.

## Clarify

- Clarify point of card 402.

## Brute force

O(n²) for card 402.

```
for i in range(n):
    for j in range(n):
        check(i, j)
```

## Bottleneck

- Card 402 repeats work in the brute force.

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

- The invariant of card 402.

## Time and space

- Time O(n) for card 402.

## Variation

Q: What if card 402 changes?

A: The answer of card 402.
