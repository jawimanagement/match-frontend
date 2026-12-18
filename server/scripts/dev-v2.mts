import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const compiler = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));
const env = { ...process.env, NODE_ENV: "development" };
const runtimeArgs = ["--enable-source-maps", "--watch"];
// Opt in to a debugger without exposing the inspector on the LAN.
if (process.env.V2_INSPECT === "1") runtimeArgs.push("--inspect=127.0.0.1:9229");
runtimeArgs.push("dist/v2.js");

const children = [
  spawn(process.execPath, [compiler, "--watch", "--preserveWatchOutput", "--sourceMap", "--inlineSources"], { cwd, env, stdio: "inherit" }),
  spawn(process.execPath, runtimeArgs, { cwd, env, stdio: "inherit" }),
];
let stopping = false;
/** Stop both the TypeScript watcher and the v2 server watcher on exit. */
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
