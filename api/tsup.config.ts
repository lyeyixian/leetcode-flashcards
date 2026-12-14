import { defineConfig } from "tsup";

// One file with every dependency inside, except better-sqlite3, which has a native part.
export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node24",
  outDir: "dist",
  clean: true,
  noExternal: [/^(?!better-sqlite3)/],
  external: ["better-sqlite3"],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
