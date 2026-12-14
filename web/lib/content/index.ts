import path from "node:path";
import { readContent } from "./read";
import type { Content } from "./types";

let cached: Content | undefined;

/** The content of the site. CONTENT_DIR selects the folder, so the tests can use fixtures/content. */
export function getContent(): Content {
  if (!cached) {
    const dir = process.env.CONTENT_DIR
      ? path.resolve(process.env.CONTENT_DIR)
      : path.resolve(process.cwd(), "..", "content");
    cached = readContent(dir);
  }
  return cached;
}

export * from "./types";

/** The content for the browser, with the pattern page sections left out. */
export function getClientContent(): import("./client").ClientContent {
  const c = getContent();
  return {
    cards: c.cards,
    patterns: c.patterns.map(({ id, name, lookalikes, templates, problems }) => ({
      id,
      name,
      lookalikes,
      templates,
      problems,
    })),
    popularLists: c.popularLists,
    companyLists: c.companyLists,
    companies: c.companies,
    tree: c.tree,
  };
}
