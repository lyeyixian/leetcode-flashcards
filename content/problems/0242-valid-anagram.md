---
number: 242
title: Valid Anagram
difficulty: Easy
url: https://leetcode.com/problems/valid-anagram/
pattern: arrays-and-hashing
template: value to index or count
source: new
ask: Return true if t uses the same letters as s, each the same number of times.
example: "s = \"anagram\", t = \"nagaram\" gives true. \"rat\", \"car\" gives false"
constraints: "1 <= len(s), len(t) <= 5 * 10^4, lowercase a to z"
---

## Pattern

- Arrays and hashing, value to index or count template.
- Key: count each letter up for s and down for t, then all counts are 0.

## Clarify

- Only lowercase letters, or any Unicode?
- Different lengths return false at once?

## Brute force

O(n log n). Sort both and compare.

```
return sorted(s) == sorted(t)
```

## Optimised

```
if len(s) != len(t): return False
count = [0] * 26
for a, b in zip(s, t):
    count[ord(a) - 97] += 1
    count[ord(b) - 97] -= 1
return all(c == 0 for c in count)
```

## Invariant

- After i steps, `count[c]` is the number of `c` in `s[:i]` less the number in `t[:i]`.

## Time and space

- Time O(n).
- Space O(1), 26 counts.

## Variation

Q: What if the input can hold any Unicode character?

A: Use a dict or `Counter` in place of the array of 26. The time stays O(n), and the space is O(distinct characters).
