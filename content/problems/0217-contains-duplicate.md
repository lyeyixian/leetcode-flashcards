---
number: 217
title: Contains Duplicate
difficulty: Easy
url: https://leetcode.com/problems/contains-duplicate/
pattern: arrays-and-hashing
template: value to index or count
source: new
ask: Return true if any value appears at least twice in nums.
example: "[1,2,3,1] gives true. [1,2,3,4] gives false"
constraints: "1 <= n <= 10^5, -10^9 <= nums[i] <= 10^9"
---

## Pattern

- Arrays and hashing, value to index or count template.
- Key: a set of the values seen so far.

## Clarify

- Can I change or sort the input?
- n up to 10^5, so aim for O(n).

## Brute force

O(n²). Compare each pair.

```
for i in range(n):
    for j in range(i + 1, n):
        if nums[i] == nums[j]: return True
return False
```

## Bottleneck

- Each new value rechecks every value before it.
- A set answers "seen before?" in O(1).

## Optimised

- Middle step: sort, then check neighbours, O(n log n) time and O(1) extra space.

```
seen = set()
for x in nums:
    if x in seen: return True
    seen.add(x)
return False
```

## Invariant

- Before each check, `seen` holds exactly the values to the left of `x`.

## Time and space

- Time O(n).
- Space O(n).

## Variation

Q: What if a duplicate must be at most k indexes apart?

A: Keep a set of only the last k values. Remove `nums[i - k]` when the window passes it. This is LeetCode 219.
