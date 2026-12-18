import { existsSync, rmSync } from "node:fs";
import { loadState, statePath, stopNode } from "./support/stack";

/** Stop every process and drop the disposable schemas; set E2E_KEEP=1 to leave the stack running for debugging. */
export default async function globalTeardown() {
  if (process.env.E2E_KEEP === "1" || !existsSync(statePath)) return;
  const state = loadState();
  for (const node of Object.values(state.nodes)) await stopNode(node);
  rmSync(statePath);
}
