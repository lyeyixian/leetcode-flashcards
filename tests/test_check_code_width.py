"""A pseudocode line over 45 characters fails the check, which names its file
and line (plan of 28 December 2026, decision 7: split long code lines by hand, for the iPhone)."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "check_code_width.py"

# Lines from real cards. The front matter and the bullet are longer than 45
# characters but are not code. The code line in NARROW is exactly 45.
NARROW = """---
ask: numbers is sorted and 1-indexed. Return the 1-indexed positions.
---

## Bottleneck

- The inner loop tries every j, but the array is sorted.

## Brute force

```
for i in range(n):
    for j in range(i + 1, n):
        if numbers[i] + numbers[j] == target:
            return [i + 1, j + 1]
```
"""

# The last two code lines are 52 and 46 characters.
WIDE = """## Optimised

```
for a in range(1, amount + 1):
    for c in coins:
        if c <= a: dp[a] = min(dp[a], dp[a - c] + 1)
return dp[amount] if dp[amount] != inf else -1
```
"""


def check(cards):
    with tempfile.TemporaryDirectory() as root:
        problems = Path(root, "content", "problems")
        problems.mkdir(parents=True)
        for name, text in cards.items():
            Path(problems, name).write_text(text, encoding="utf-8")
        return subprocess.run(
            [sys.executable, str(SCRIPT), root], capture_output=True, text=True
        )


class CodeWidth(unittest.TestCase):
    def test_a_long_code_line_fails_with_its_file_and_line(self):
        result = check({"0167-two-sum.md": NARROW, "0322-coin-change.md": WIDE})
        self.assertEqual(result.returncode, 1)
        self.assertEqual(
            result.stdout.splitlines()[:2],
            [
                "content/problems/0322-coin-change.md:6: 52 characters, limit 45",
                "content/problems/0322-coin-change.md:7: 46 characters, limit 45",
            ],
        )
        self.assertNotIn("0167", result.stdout)

    def test_45_characters_and_long_prose_pass(self):
        result = check({"0167-two-sum.md": NARROW})
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
