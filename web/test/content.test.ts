import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentError, readCard, readContent, splitSections, walk } from "@/lib/content/read";
import { pathTo } from "@/lib/tree";

const root = path.resolve(import.meta.dirname, "..", "..");

describe("the real content", () => {
  const content = readContent(path.join(root, "content"));

  it("has the 17 patterns in study order, starting with Arrays and hashing", () => {
    expect(content.patterns).toHaveLength(17);
    expect(content.patterns[0]?.name).toBe("Arrays and hashing");
    expect(content.patterns[2]?.id).toBe("sliding-window");
  });

  it("gives each card a tree path that leads to its pattern", () => {
    for (const c of content.cards) expect(walk(content.tree, c.treePath)).toBe(c.pattern);
  });

  it("reaches every pattern from the decision tree", () => {
    for (const p of content.patterns) expect(pathTo(content.tree, p.id)).not.toBeNull();
  });

  it("reads Blind 75 and NeetCode 150", () => {
    expect(content.popularLists.map((l) => [l.id, l.problems.length])).toEqual([
      ["blind-75", 75],
      ["neetcode-150", 150],
    ]);
  });

  it("finds the default companies", () => {
    for (const id of ["jane-street", "google", "stripe", "supabase", "tiktok"]) {
      expect(content.companies.some((c) => c.id === id)).toBe(true);
    }
    expect(content.companies.find((c) => c.id === "supabase")?.hasCards).toBe(false);
  });
});

describe("the fixture content", () => {
  it("passes the checks", () => {
    expect(() => readContent(path.join(root, "fixtures", "content"))).not.toThrow();
  });
});

describe("card checks", () => {
  const good = `---
number: 1
title: T
difficulty: Easy
url: https://leetcode.com/problems/t/
pattern: p
template: t
source: attempted
ask: a
example: e
constraints: c
---

## Pattern

- Key: k

## Clarify

- c

## Brute force

b

## Optimised

- Middle step: m

\`\`\`
x = 1
\`\`\`

## Invariant

i

## Time and space

t

## Variation

Q: q?

A: a.
`;

  it("reads a card with no Bottleneck step", () => {
    const c = readCard("x.md", good);
    expect(c.steps.map((s) => s.name)).toEqual([
      "Pattern",
      "Clarify",
      "Brute force",
      "Optimised",
      "Invariant",
      "Time and space",
      "Variation",
    ]);
    expect(c.key).toBe("k");
    const opt = c.steps.find((s) => s.name === "Optimised");
    expect(opt?.code).toBe("x = 1");
    expect(opt?.notesHtml).toContain("Middle step");
    expect(c.steps.at(-1)?.question).toBe("q?");
  });

  it("fails on a missing step", () => {
    expect(() => readCard("x.md", good.replace("## Invariant\n\ni\n", ""))).toThrow(ContentError);
  });

  it("fails on a step out of order", () => {
    const swapped = good
      .replace("## Clarify\n\n- c\n", "")
      .replace("## Invariant", "## Clarify\n\n- c\n\n## Invariant");
    expect(() => readCard("x.md", swapped)).toThrow(/out of order/);
  });

  it("fails on a bad front matter field", () => {
    expect(() => readCard("x.md", good.replace("difficulty: Easy", "difficulty: Simple"))).toThrow(/difficulty/);
  });

  it("splits sections but not inside code blocks", () => {
    expect(splitSections("## A\n```\n## not\n```\n## B\nx").map((s) => s.title)).toEqual(["A", "B"]);
  });
});
