---
id: sliding-window
name: Sliding window
order: 3
problems: [301, 302, 303]
lookalikes: [two-pointers, arrays-and-hashing, stack]
---

## Core idea

- The core idea of sliding window.

## Recognise it

- "sliding window cue word"

### Questions to ask

1. Is it sliding window?

### Looks right but isn't

- A sliding window look-alike that needs a different pattern.

## Brute force it beats

- Every pair, O(n²).

## Templates

### Longest window

Cue: "longest window cue".

- First do the longest window step.
- Then record.

```python
# longest window template
for x in nums:
    step(x)
```

### Shortest window

Cue: "shortest window cue".

- First do the shortest window step.
- Then record.

```python
# shortest window template
for x in nums:
    step(x)
```

## Problems

| # | Problem | Template | Key |
| -- | -- | -- | -- |

## Cost

- Time O(n).
