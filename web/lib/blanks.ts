export type CodePart = { text: string; blank: boolean };

/**
 * Hides parts of the Optimised pseudocode: the condition of the first `while`
 * or `if`, and the right side of the first update inside a loop. A line keeps
 * its indent and keywords, so the person recalls only the hidden part.
 */
export function blankCode(code: string, maxBlanks = 2): CodePart[][] {
  const lines = code.split("\n");
  const out: CodePart[][] = lines.map((l) => [{ text: l, blank: false }]);
  let blanks = 0;

  const condition = lines.findIndex((l) => /^\s*(while|if|elif)\s+.+:\s*/.test(l));
  if (condition >= 0) {
    const l = lines[condition] as string;
    const m = l.match(/^(\s*(?:while|if|elif)\s+)(.+?)(:)(.*)$/);
    if (m) {
      out[condition] = [
        { text: m[1] as string, blank: false },
        { text: m[2] as string, blank: true },
        { text: `${m[3]}${m[4]}`, blank: false },
      ];
      blanks++;
    }
  }

  if (blanks < maxBlanks) {
    const update = lines.findIndex(
      (l, i) => i !== condition && /^\s+/.test(l) && /^\s*[\w.[\]]+\s*(\+=|-=|\*=|=)\s*\S/.test(l) && !/==/.test(l),
    );
    if (update >= 0) {
      const l = lines[update] as string;
      const m = l.match(/^(\s*[\w.[\]]+\s*(?:\+=|-=|\*=|=)\s*)(.+)$/);
      if (m) {
        out[update] = [
          { text: m[1] as string, blank: false },
          { text: m[2] as string, blank: true },
        ];
        blanks++;
      }
    }
  }
  return out;
}
