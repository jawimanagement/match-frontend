import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const compiler = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));
const children = [
  spawn(process.execPath, [compiler, "--watch", "--preserveWatchOutput"], { cwd, stdio: "inherit" }),
  spawn(process.execPath, ["--watch", "dist/index.js"], { cwd, stdio: "inherit" }),
];
let stopping = false;
function stop(code: number): void {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
}
for (const child of children) {
  child.once("error", error => { console.error(error); stop(1); });
  child.once("exit", code => { if (!stopping) stop(code ?? 1); });
}
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));
