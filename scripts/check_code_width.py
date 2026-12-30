"""Fail when a pseudocode line on a problem card is too wide for the iPhone.

Usage: python3 scripts/check_code_width.py [repository root]
"""

import sys
from pathlib import Path

# A code line in the panel holds this many characters at the iPhone's width.
LIMIT = 45


def long_lines(card):
    """Yield (line number, length) for each code line over LIMIT."""
    in_code = False
    for number, line in enumerate(card.read_text(encoding="utf-8").splitlines(), 1):
        if line.lstrip().startswith("```"):
            in_code = not in_code
        elif in_code and len(line) > LIMIT:
            yield number, len(line)


def main(root):
    cards = sorted(Path(root, "content", "problems").glob("*.md"))
    lines = cards_over = 0
    for card in cards:
        found = list(long_lines(card))
        for number, length in found:
            name = card.relative_to(root).as_posix()
            print(f"{name}:{number}: {length} characters, limit {LIMIT}")
        lines += len(found)
        cards_over += bool(found)
    print(f"{lines} long lines on {cards_over} of {len(cards)} cards")
    return 1 if lines else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parents[1]))
