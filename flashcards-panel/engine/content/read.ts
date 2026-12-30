import fs from "node:fs";
import path from "node:path";
import { Marked } from "../../vendor/marked.js";
import * as YAML from "../../vendor/yaml.js";
import { z } from "../../vendor/zod.js";
import { pathTo } from "../tree.ts";
import {
  type Answer,
  type Card,
  type CardStep,
  type Company,
  type Content,
  type DecisionTree,
  type Pattern,
  POPULAR_LIST_IDS,
  type ProblemList,
  REQUIRED_STEPS,
  STEP_NAMES,
  type StepName,
} from "./types.ts";

/** Splits the YAML front matter from the Markdown below it. */
function matter(text: string): { data: unknown; content: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  return m ? { data: YAML.parse(m[1] ?? ""), content: text.slice(m[0].length) } : { data: {}, content: text };
}

const marked = new Marked({ gfm: true });
const md = (s: string) => marked.parse(s.trim(), { async: false }) as string;

const CardFront = z.object({
  number: z.number().int().positive(),
  title: z.string().min(1),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  url: z.url(),
  pattern: z.string().min(1),
  template: z.string().min(1),
  source: z.enum(["attempted", "new"]),
  ask: z.string().min(1),
  example: z.string().min(1),
  constraints: z.string().min(1),
  tree_path: z.array(z.enum(["yes", "no"])).optional(),
});

const PatternFront = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  order: z.number().int().positive(),
  problems: z.array(z.number().int().positive()),
  lookalikes: z.array(z.string()).length(3),
});

const PATTERN_SECTIONS = ["Core idea", "Recognise it", "Brute force it beats", "Templates", "Problems", "Cost"];

const ListFile = z.object({ name: z.string().min(1), problems: z.array(z.number().int().positive()) });
const CompaniesFile = z.object({
  companies: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1) })),
});
const TreeFile = z.object({
  root: z.string(),
  questions: z.record(z.string(), z.object({ text: z.string().min(1), yes: z.string(), no: z.string() })),
});

export class ContentError extends Error {
  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = "ContentError";
  }
}

/** Splits Markdown on headings of one level, such as "## ". Text before the first heading is dropped. */
export function splitSections(body: string, level = 2): { title: string; body: string }[] {
  const marker = `${"#".repeat(level)} `;
  const out: { title: string; body: string }[] = [];
  let inFence = false;
  for (const line of body.split("\n")) {
    if (line.trimStart().startsWith("```")) inFence = !inFence;
    if (!inFence && line.startsWith(marker)) {
      out.push({ title: line.slice(marker.length).trim(), body: "" });
    } else if (out.length > 0) {
      const last = out[out.length - 1] as { body: string };
      last.body += `${line}\n`;
    }
  }
  return out.map((s) => ({ title: s.title, body: s.body.trim() }));
}

function parseZod<T>(schema: z.ZodType<T>, data: unknown, file: string): T {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new ContentError(file, r.error.issues.map((i) => `${i.path.join(".") || "(root)"} ${i.message}`).join("; "));
  }
  return r.data;
}

function readStep(name: StepName, body: string, file: string): CardStep {
  const step: CardStep = { name, html: md(body) };
  if (name === "Optimised") {
    const m = body.match(/```[^\n]*\n([\s\S]*?)```/);
    if (!m) throw new ContentError(file, "the Optimised step has no code block");
    step.code = (m[1] ?? "").replace(/\n$/, "");
    const notes = body.replace(m[0], "").trim();
    step.notesHtml = notes ? md(notes) : "";
  }
  if (name === "Variation") {
    const q = body.match(/^Q:\s*(.+)$/m);
    const a = body.match(/^A:\s*([\s\S]+)$/m);
    if (!q || !a) throw new ContentError(file, "the Variation step needs a Q: line and an A: line");
    step.question = (q[1] ?? "").trim();
    step.answerHtml = md(a[1] ?? "");
  }
  return step;
}

export function readCard(file: string, text: string): Omit<Card, "treePath"> & { treePathOverride?: Answer[] } {
  const { data, content } = matter(text);
  const front = parseZod(CardFront, data, file);
  const sections = splitSections(content);
  const steps: CardStep[] = [];
  let last = -1;
  for (const s of sections) {
    const i = STEP_NAMES.indexOf(s.title as StepName);
    if (i < 0) throw new ContentError(file, `unknown step "${s.title}"`);
    if (i <= last) throw new ContentError(file, `the step "${s.title}" is out of order`);
    last = i;
    steps.push(readStep(s.title as StepName, s.body, file));
  }
  for (const r of REQUIRED_STEPS) {
    if (!steps.some((s) => s.name === r)) throw new ContentError(file, `the step "${r}" is missing`);
  }
  const patternBody = sections.find((s) => s.title === "Pattern")?.body ?? "";
  const key = patternBody.match(/^- Key:\s*(.+)$/m)?.[1]?.trim();
  if (!key) throw new ContentError(file, 'the Pattern step needs a "- Key:" line');
  const { tree_path, ...rest } = front;
  return { ...rest, key, steps, treePathOverride: tree_path };
}

export function readPattern(file: string, text: string): Pattern {
  const { data, content } = matter(text);
  const front = parseZod(PatternFront, data, file);
  const sections = splitSections(content);
  const titles = sections.map((s) => s.title);
  if (titles.join("|") !== PATTERN_SECTIONS.join("|")) {
    throw new ContentError(file, `the sections must be ${PATTERN_SECTIONS.join(", ")}`);
  }
  const templatesBody = sections.find((s) => s.title === "Templates")?.body ?? "";
  const templates = splitSections(templatesBody, 3).map((t) => ({ name: t.title, html: md(t.body) }));
  return {
    ...front,
    sections: sections.map((s) => ({ title: s.title, html: s.title === "Problems" ? "" : md(s.body) })),
    templates,
  };
}

function readTree(file: string, text: string, patternIds: Set<string>): DecisionTree {
  const raw = parseZod(TreeFile, YAML.parse(text), file);
  const ids = new Set(Object.keys(raw.questions));
  if (!ids.has(raw.root)) throw new ContentError(file, `the root "${raw.root}" is not a question`);
  for (const [id, q] of Object.entries(raw.questions)) {
    if (patternIds.has(id)) throw new ContentError(file, `the question id "${id}" is also a pattern id`);
    for (const target of [q.yes, q.no]) {
      if (!ids.has(target) && !patternIds.has(target)) {
        throw new ContentError(file, `"${id}" leads to "${target}", which is not a question or a pattern`);
      }
    }
  }
  return { root: raw.root, questions: Object.entries(raw.questions).map(([id, q]) => ({ id, ...q })) };
}

function readYaml(dir: string, name: string) {
  const file = path.join(dir, name);
  return { file, text: fs.readFileSync(file, "utf8") };
}

/** Reads and checks all of content/. Throws a ContentError on the first file that breaks the format. */
export function readContent(dir: string): Content {
  const patterns = fs
    .readdirSync(path.join(dir, "patterns"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => readPattern(`patterns/${f}`, fs.readFileSync(path.join(dir, "patterns", f), "utf8")))
    .sort((a, b) => a.order - b.order);
  const patternIds = new Set(patterns.map((p) => p.id));
  for (const p of patterns) {
    if (p.id === "" || patterns.filter((q) => q.id === p.id).length > 1) {
      throw new ContentError(`patterns/${p.id}.md`, "the pattern id is not unique");
    }
    for (const l of p.lookalikes) {
      if (!patternIds.has(l) || l === p.id) {
        throw new ContentError(`patterns/${p.id}.md`, `the look-alike "${l}" is not a different pattern`);
      }
    }
  }

  const treeFile = readYaml(dir, "decision-tree.yaml");
  const tree = readTree("decision-tree.yaml", treeFile.text, patternIds);

  const rawCards = fs
    .readdirSync(path.join(dir, "problems"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({
      file: `problems/${f}`,
      card: readCard(`problems/${f}`, fs.readFileSync(path.join(dir, "problems", f), "utf8")),
    }));

  const cards: Card[] = [];
  const seen = new Set<number>();
  for (const { file, card } of rawCards) {
    if (seen.has(card.number)) throw new ContentError(file, `problem ${card.number} has two cards`);
    seen.add(card.number);
    if (!patternIds.has(card.pattern)) throw new ContentError(file, `the pattern "${card.pattern}" does not exist`);
    const { treePathOverride, ...rest } = card;
    let treePath: Answer[];
    if (treePathOverride) {
      const leaf = walk(tree, treePathOverride);
      if (leaf !== card.pattern) {
        throw new ContentError(file, `tree_path leads to "${leaf ?? "a question"}", not to "${card.pattern}"`);
      }
      treePath = treePathOverride;
    } else {
      const p = pathTo(tree, card.pattern);
      if (!p) throw new ContentError(file, `no path in the decision tree leads to "${card.pattern}"`);
      treePath = p;
    }
    cards.push({ ...rest, treePath });
  }
  cards.sort((a, b) => a.number - b.number);

  for (const p of patterns) {
    for (const n of p.problems) {
      const c = cards.find((x) => x.number === n);
      if (!c) throw new ContentError(`patterns/${p.id}.md`, `problem ${n} has no card`);
      if (c.pattern !== p.id) throw new ContentError(`patterns/${p.id}.md`, `problem ${n} is a card of "${c.pattern}"`);
    }
  }

  const listsDir = path.join(dir, "lists");
  const listFiles = fs.existsSync(listsDir) ? fs.readdirSync(listsDir).filter((f) => f.endsWith(".yaml")) : [];
  const lists = new Map<string, ProblemList>();
  for (const f of listFiles) {
    const raw = parseZod(ListFile, YAML.parse(fs.readFileSync(path.join(listsDir, f), "utf8")), `lists/${f}`);
    lists.set(f.replace(/\.yaml$/, ""), { id: f.replace(/\.yaml$/, ""), ...raw });
  }

  const companiesFile = readYaml(dir, "companies.yaml");
  const companiesRaw = parseZod(CompaniesFile, YAML.parse(companiesFile.text), "companies.yaml");
  const companyLists: Record<string, ProblemList> = {};
  const companies: Company[] = companiesRaw.companies.map((c) => {
    const list = lists.get(`company-${c.id}`);
    if (list) companyLists[c.id] = list;
    return { ...c, hasCards: Boolean(list) };
  });
  for (const id of lists.keys()) {
    if (id.startsWith("company-") && !companies.some((c) => `company-${c.id}` === id)) {
      throw new ContentError(`lists/${id}.yaml`, "the company is not in companies.yaml");
    }
  }

  const popularLists = POPULAR_LIST_IDS.map((id) => lists.get(id)).filter((l): l is ProblemList => Boolean(l));

  return { cards, patterns, popularLists, companyLists, companies, tree };
}

/** Follows answers from the root. Returns the pattern at the end, or null if the answers stop at a question. */
export function walk(tree: DecisionTree, answers: Answer[]): string | null {
  let node = tree.root;
  for (const a of answers) {
    const q = tree.questions.find((x) => x.id === node);
    if (!q) return null;
    node = q[a];
  }
  return tree.questions.some((x) => x.id === node) ? null : node;
}
