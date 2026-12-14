// Runs the API and the web app for local work. Ctrl+C stops both and exits with code 0.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const apps = [
  { name: "api", color: 36 },
  { name: "web", color: 35 },
];

let stopping = false;
const children = apps.map(({ name, color }) => {
  const child = spawn("pnpm", ["--silent", "--filter", `@lf/${name}`, "run", "dev"], {
    env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const prefix = `\x1b[${color}m${name}\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on("line", (line) => process.stdout.write(`${prefix}${line}\n`));
  }
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(`${prefix}stopped (${signal ?? `exit code ${code}`}). Stopping the other app.`);
      stop(code || 1);
    }
  });
  return child;
});

let exitCode = 0;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  exitCode = code;
  for (const child of children) if (child.exitCode === null) child.kill("SIGTERM");
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

await Promise.all(
  children.map(
    (child) =>
      new Promise((resolve) => {
        if (child.exitCode !== null || child.signalCode !== null) resolve();
        else child.on("exit", resolve);
      }),
  ),
);
process.exit(exitCode);
