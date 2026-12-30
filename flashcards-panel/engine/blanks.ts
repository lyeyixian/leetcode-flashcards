/** A piece of one line of code. `blank` numbers the hidden thing it belongs to; one tap opens all its pieces. */
export type CodePart = { text: string; blank: number | false };

/** Calls `at` for each character that is code, not in a string or a comment, with its bracket depth. */
function scan(text: string, at: (char: string, index: number, depth: number) => void) {
  let depth = 0, quote = "", comment = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i] as string;
    if (comment) comment = c !== "\n";
    else if (quote) {
      if (c === "\\") i++;
      else if (c === quote || c === "\n") quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "#") comment = true;
    else {
      if (")]}".includes(c)) depth--;
      at(c, i, depth);
      if ("([{".includes(c)) depth++;
    }
  }
}

/** The statements of a block. Lines wrapped inside brackets are one statement. */
function statements(code: string): string[] {
  const ends: number[] = [];
  scan(code, (c, i, depth) => { if (c === "\n" && depth <= 0) ends.push(i); });
  return [...ends, code.length].map((end, i) => code.slice(i ? (ends[i - 1] as number) + 1 : 0, end));
}

/** Where the condition of a `while`, `if` or `elif` statement starts and ends. */
function conditionIn(statement: string): [number, number] | null {
  const head = statement.match(/^\s*(?:while|if|elif)\b\s*/);
  if (!head) return null;
  let colon = -1;
  scan(statement, (c, i, depth) => { if (colon < 0 && c === ":" && depth === 0 && statement[i + 1] !== "=") colon = i; });
  const from = head[0].length, to = statement.slice(0, colon).trimEnd().length;
  return colon < 0 || to <= from ? null : unwrapped(statement, from, to);
}

/** Brackets put around the whole hidden part only to wrap it stay in view. */
function unwrapped(statement: string, from: number, to: number): [number, number] {
  const inside = statement.slice(from, to);
  if (!inside.includes("\n") || !inside.startsWith("(")) return [from, to];
  let closes = -1;
  scan(inside, (c, i, depth) => { if (closes < 0 && c === ")" && depth === 0) closes = i; });
  return closes === inside.length - 1 ? [from + 1, to - 1] : [from, to];
}

/** Where the right side of an assignment inside a loop or a block starts and ends. */
function updateIn(statement: string): [number, number] | null {
  const m = statement.match(/^\s+[\w.[\]]+\s*(\+=|-=|\*=|=)\s*(?=\S)/);
  return m && !/==/.test(statement) ? unwrapped(statement, m[0].length, statement.trimEnd().length) : null;
}

/**
 * Hides parts of the Optimised pseudocode: the condition of the first `while`
 * or `if`, and the right side of the first update inside a loop. A line keeps
 * its indent and keywords, so the person recalls only the hidden part.
 */
export function blankCode(code: string, maxBlanks = 2): CodePart[][] {
  const all = statements(code);
  const hide = new Map<number, [number, number]>();
  const condition = all.findIndex((s) => conditionIn(s));
  if (condition >= 0) hide.set(condition, conditionIn(all[condition] as string) as [number, number]);
  const update = all.findIndex((s, i) => i !== condition && updateIn(s));
  if (update >= 0 && hide.size < maxBlanks) hide.set(update, updateIn(all[update] as string) as [number, number]);

  const ids = [...hide.keys()].sort((a, b) => a - b);
  return all.flatMap((statement, i) => {
    let at = 0;
    return statement.split("\n").map((line) => {
      const start = at, end = at + line.length;
      at = end + 1;
      const range = hide.get(i);
      const from = range ? Math.max(range[0], start + line.length - line.trimStart().length) : end;
      const to = range ? Math.min(range[1], end) : end;
      if (from >= to) return [{ text: line, blank: false as const }];
      return [
        { text: line.slice(0, from - start), blank: false as const },
        { text: line.slice(from - start, to - start), blank: ids.indexOf(i) },
        { text: line.slice(to - start), blank: false as const },
      ].filter((p) => p.text);
    });
  });
}
