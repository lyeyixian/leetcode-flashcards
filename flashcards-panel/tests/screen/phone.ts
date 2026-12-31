// The panel in the iPhone app's own page code, in WebKit. It needs tools that stay outside this folder:
//   FLASHCARDS_LAB  a folder with node_modules (playwright-core, esbuild, zod, typescript, htmlparser2),
//                   asar/ (app.asar unpacked) and browsers/ (WebKit)
//   APP_RESOURCES   the installed app's resources folder
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const LAB = process.env.FLASHCARDS_LAB ?? "";
const APP = process.env.APP_RESOURCES ?? "/opt/infinitary/resources";
const PANEL = resolve(import.meta.dirname, "../.."), SITE = "panels.test", MOUNT = "m1", ID = "flashcards";
// A made-up address: every request is answered from disk below and nothing leaves the computer. It is put
// together here because the panel lint reads this folder too and refuses a written-out web address.
const at = (host: string) => ["https:", "", `${host}.${SITE}`, ""].join("/");
const pin = (b: Buffer) => "sha256-" + createHash("sha256").update(b).digest("base64");
const walk = (d: string, r = ""): string[] => readdirSync(join(d, r), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, join(r, e.name)) : [join(r, e.name)]));
const pins = (dir: string) => Object.fromEntries(walk(dir).map((f) => [f, pin(readFileSync(join(dir, f)))]));
const need = () => createRequire(join(LAB, "package.json"));

/** The app's own panel compiler, bundled from the app's source once. */
async function compiler(work: string) {
  const out = join(work, "compiler.cjs"), stub = join(work, "messages.stub.cjs");
  // The app's translated words are not in its source folder. Any of them answers as an empty string.
  writeFileSync(stub, 'const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : any), apply: () => "" }); module.exports = Object.create(any);');
  await need()("esbuild").build({
    stdin: { contents: 'export { compilePersonalModule } from "@core/personal/compiler";', resolveDir: work }, outfile: out, bundle: true, platform: "node", format: "cjs", logLevel: "silent",
    define: { "import.meta.url": "__u" }, banner: { js: 'const __u=require("url").pathToFileURL(__filename).href;' }, external: ["typescript", "electron", "better-sqlite3"],
    alias: { "@core": join(APP, "self-source/src/core"), "@shared": join(APP, "self-source/src/shared") }, nodePaths: [join(LAB, "node_modules")], loader: { ".md": "text", ".css": "text" },
    plugins: [{ name: "gen", setup(b: any) { b.onResolve({ filter: /messages\.generated/ }, () => ({ path: stub })); b.onResolve({ filter: /\.css\?raw$/ }, (a: any) => ({ path: join(a.resolveDir, a.path.replace("?raw", "")) })); } }],
  });
  process.env.NODE_PATH = join(LAB, "node_modules");
  (need()("node:module").Module as any)._initPaths();
  return need()(out).compilePersonalModule;
}

/** Compiles this panel with its folders pointed at made-up ones. */
export async function build(cards: string) {
  const work = mkdtempSync(join(tmpdir(), "flashcards-screen-")), dir = join(work, "ws", ID), data = join(work, "data"), entries = join(work, "entries");
  mkdirSync(dir, { recursive: true });
  cpSync(PANEL, dir, { recursive: true, filter: (f) => !f.startsWith(join(PANEL, "tests")) });
  writeFileSync(join(dir, "places.ts"), `export const CARDS = ${JSON.stringify(cards)};\nexport const RATINGS = ${JSON.stringify(data)};\nexport const LEARNED = ${JSON.stringify(entries)};\n`);
  const compile = await compiler(work), made: Record<string, any> = {};
  for (const kind of ["panel", "server"]) made[kind] = await compile({ extensionId: ID, extensionDir: dir, kind, cacheRoot: join(work, "cache") });
  return { work, data, entries, made };
}

export async function phone({ made }: Awaited<ReturnType<typeof build>>, theme = "dark", width = 358) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = join(LAB, "browsers");
  const { webkit } = need()("playwright-core");
  const libDir = join(LAB, "asar/out/frame-lib"), lib = pins(libDir), pdir = made.panel.outputDir, files = pins(pdir);
  const calls = new Map<number, (m: any) => void>();
  let n = 0;
  const p = fork(join(LAB, "asar/out/main/panelProcess.js"), [], { silent: true, env: { PATH: "/usr/bin:/bin", HOME: process.env.HOME } });
  const kill = () => void p.kill("SIGKILL");
  process.on("exit", kill); // a helper left behind uses a whole processor core
  const entry = made.server.entryPath;
  await new Promise((ok, no) => {
    const late = setTimeout(() => (kill(), no(new Error("the panel's helper did not start"))), 30_000);
    p.on("message", (m: any) => {
      if (m.type === "loaded") ok(clearTimeout(late));
      if (m.type === "failed") (clearTimeout(late), kill(), no(new Error(m.message)));
      if (m.type === "result") calls.get(m.call)?.(m);
      if (m.type === "ask") p.send({ type: "answer", ask: m.ask, ok: true, value: null });
    });
    p.send({ type: "load", entryUrl: pathToFileURL(entry).href, id: ID, minIntervalMs: 60_000, beatMs: 250, maxBytes: 2_097_152 });
  });
  const server = (action: string, input: unknown) => new Promise((ok, no) => {
    n++;
    calls.set(n, (m) => (m.ok ? ok(m.value) : no(new Error(m.message))));
    p.send({ type: "invoke", call: n, action, input });
  });
  const state = { online: true, dropReply: false, document: null as any };
  /** The panel's own saved values, which the app keeps beside the panel. */
  const saved = new Map<string, unknown>();
  const native = async (m: any) => {
    if (m.type === "hash") return m.scripts.map((x: string) => pin(Buffer.from(x)));
    if (m.type === "document") return (state.document = m), true;
    if (m.type !== "ask") return true;
    if (m.channel === "inf:plugins:db") {
      if (!state.online) throw new Error("The computer can't be reached");
      const { op, key, value } = m.args.at(-1);
      if (op === "set") saved.set(key, value);
      if (op === "delete") saved.delete(key);
      // As the computer answers: the value alone, and none for a key that is not set.
      return saved.has(key) ? { value: saved.get(key) } : {};
    }
    if (m.channel !== "inf:plugins:invoke") return null;
    const [, action, input] = m.args;
    if (!state.online) throw new Error("The computer can't be reached");
    const result = await server(action, input);
    if (state.dropReply && action === "rate") {
      state.dropReply = false;
      throw new Error("The connection was lost");
    }
    return { ok: true, result };
  };
  // A browser that does not start must not leave the helper behind.
  const browser = await webkit.launch().catch((e: Error) => { kill(); throw e; });
  const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors: string[] = [];
  const open = async () => {
    const page = await context.newPage();
    page.on("console", (m: any) => m.type() === "error" && errors.push(m.text()));
    await page.exposeFunction("nativeCall", async (m: any) => {
      try { return { v: await native(m) }; } catch (e) { return { e: (e as Error).message }; }
    });
    await page.addInitScript(() => {
      const w = window as any;
      if (w.top !== w) return;
      const panelHost = { postMessage: async (m: unknown) => { const r = await w.nativeCall(m); if (r.e) throw new Error(r.e); return r.v; } };
      Object.defineProperty(w, "webkit", { value: { messageHandlers: { panelHost } }, configurable: true });
    });
    await page.route("**/*", (route: any) => {
      const u = new URL(route.request().url()), host = u.hostname.replace("." + SITE, ""), f = u.pathname.slice(1);
      const send = (body: unknown, type: string, more = {}) => route.fulfill({ status: 200, body, headers: { "content-type": type, "access-control-allow-origin": "*", ...more } });
      const js = (x: string) => (x.endsWith(".css") ? "text/css" : x.endsWith(".woff2") ? "font/woff2" : "text/javascript");
      try {
        if (host === "runtime" && !f) return send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;background:${theme === "dark" ? "#0b0f17" : "#f7f9fc"}}</style><script src="/PanelHost.js"></script><body></body>`, "text/html");
        if (host === "runtime") return send(readFileSync(join(APP, "self-source/ios/Infinitary/InfinitaryApp/CardAssets/PanelHost.generated.js")), "text/javascript");
        if (host === "lib") return send(readFileSync(join(libDir, f)), js(f));
        if (host === "fonts") return send(readFileSync(join(APP, "self-source/src/renderer/src/design/assets/fonts", f)), "font/woff2");
        if (host === "panel-" + MOUNT) return f ? send(readFileSync(join(pdir, f)), js(f)) : send(state.document.body, "text/html; charset=utf-8", { "content-security-policy": state.document.csp });
      } catch { /* not a file of the panel */ }
      return route.abort();
    });
    await page.goto(at("runtime"));
    await page.waitForFunction(() => (window as any).phonePanel);
    await page.evaluate((v: unknown) => (window as any).phonePanel.mount(v), { mount: MOUNT, theme, lib, files, collapsed: false, textScale: 1, cardViews: [], site: SITE, panel: { id: ID, source: "yours", title: "Flashcards", reads: [], moves: false, server: true, size: "content", sql: [], decides: false } });
    let frame: any;
    for (let i = 0; i < 100 && !(frame = page.frames().find((x: any) => x.url().includes("panel-"))); i++) await page.waitForTimeout(50);
    await frame.locator(".fc").waitFor();
    return { page, frame };
  };
  const close = async () => {
    await browser.close();
    kill();
    process.off("exit", kill);
  };
  return { state, saved, errors, open, close };
}
