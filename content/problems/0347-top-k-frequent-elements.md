---
number: 347
title: Top K Frequent Elements
difficulty: Medium
url: https://leetcode.com/problems/top-k-frequent-elements/
pattern: heap
template: top-k
source: new
ask: Return the k most frequent values in nums, in any order.
example: "nums = [1,1,1,2,2,3], k = 2 gives [1,2]"
constraints: "1 <= n <= 10^5, k is in range, the answer is unique"
---

## Pattern

- Heap and top k, top-k template.
- Key: min-heap of size k on the count.

## Clarify

- Is the answer unique, with no ties at the edge?
- Any order in the output?

## Brute force

O(n log n). Count, then sort all values by count.

```
count = Counter(nums)
return sorted(count,
    key=count.get, reverse=True)[:k]
```

## Bottleneck

- The sort orders all distinct values, but only the top k matter.
- A heap of size k keeps only those.

## Optimised

- Middle step: bucket sort by count, O(n) time and O(n) space.

```
count = Counter(nums)
heap = []
for x, c in count.items():
    heapq.heappush(heap, (c, x))
    if len(heap) > k:
        heapq.heappop(heap)
return [x for c, x in heap]
```

## Invariant

- After each value, `heap` holds the k values with the most counts so far, with the smallest count on top.

## Time and space

- Time O(n log k).
- Space O(n) for the counts.

## Variation

Q: What if the values come as a stream, and k stays the same?

A: Keep the counts in a dict and the heap of size k. Each new value updates its count, and the heap needs a lazy check for stale entries.
