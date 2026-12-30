---
number: 1
title: Two Sum
difficulty: Easy
url: https://leetcode.com/problems/two-sum/
pattern: arrays-and-hashing
template: value to index or count
source: new
ask: Return the indexes of the two numbers in nums that add up to target. Exactly one answer exists.
example: "nums = [2,7,11,15], target = 9 gives [0,1]"
constraints: "2 <= n <= 10^4, -10^9 <= nums[i], target <= 10^9"
---

## Pattern

- Arrays and hashing, value to index or count template.
- Key: map each value to its index, and look up target - x.

## Clarify

- Exactly one answer? Can I use the same element twice? No.
- Return indexes, not values, so I cannot sort and lose them.

## Brute force

O(n²). Try each pair.

```
for i in range(n):
    for j in range(i + 1, n):
        if nums[i] + nums[j] == target:
            return [i, j]
```

## Bottleneck

- For each x, the inner loop searches for one value, target - x.
- A dict of value to index finds it in O(1).

## Optimised

- Middle step: sort pairs of (value, index), then two pointers, O(n log n).

```
index = {}
for i, x in enumerate(nums):
    if target - x in index:
        return [index[target - x], i]
    index[x] = i
```

## Invariant

- Before each check, `index` holds each value to the left of `i`, so a pair is never the same element twice.

## Time and space

- Time O(n).
- Space O(n).

## Variation

Q: What if the array is sorted?

A: Use two pointers from both ends with O(1) space. Move the left one up when the sum is too small. This is LeetCode 167.
