import { admin, buildAll, saveState, seedEvent, startNode, stopNode, type NodeState } from "./support/stack";

/** Build once and start two complete installations: A (centralized, catalog owner) and B (arena). Different
 * hostnames keep each node's cookies separate even when a test opens both. */
export default async function globalSetup() {
  buildAll();
  const started: NodeState[] = [];
  try {
    started.push(await startNode({ name: "A", id: "01M80TQZZWD6H6T8Q3KF7XHY71", host: "127.0.0.1", capabilities: ["centralized"] }));
    started.push(await startNode({ name: "B", id: "01M80TQZZWD6H6T8Q3KF7XHY72", host: "localhost", capabilities: ["arena"] }));
  } catch (error) {
    for (const node of started) await stopNode(node);
    throw error;
  }
  saveState({ admin, event: seedEvent, nodes: Object.fromEntries(started.map(node => [node.name, node])) });
}
