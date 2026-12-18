import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, openSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";

// End-to-end stacks: every node gets its own disposable scoring schema (real business migrations), service
// schema, log-services process, backend v2 and Vite frontend. Active schemas are never touched.

const root = path.resolve(import.meta.dirname, "../..");
const workspace = path.resolve(root, "..");
const serverDir = path.join(root, "server");
export const cacheDir = path.join(root, "e2e", ".cache");
const requireServer = createRequire(path.join(serverDir, "package.json"));
const pg = requireServer("pg") as typeof import("pg");
const dotenv = requireServer("dotenv") as typeof import("dotenv");

export interface NodeSpec { name: string; id: string; host: "127.0.0.1" | "localhost"; capabilities: string[] }
export interface NodeState extends NodeSpec {
  scoringSchema: string; serviceSchema: string; managementPort: number; peerPort: number; backendPort: number; frontendPort: number;
  managementToken: string; frontendURL: string; backendURL: string; pids: number[];
}
export interface StackState { admin: { username: string; password: string; userId: string; roleId: string }; event: string; nodes: Record<string, NodeState> }

export const statePath = path.join(cacheDir, "state.json");
export const admin = { username: "e2eadmin", password: "e2e-admin-password-1", userId: "01M80TQZZWD6H6T8Q3KF7XHY73", roleId: "01M80TQZZWD6H6T8Q3KF7XHY74" };
/** Shared seed event: both installations start from the same data, as the operator guide requires for LAN peers. */
export const seedEvent = "01M80TQZZWD6H6T8Q3KF7XHY70";

/** Scoring database settings from the backend's ignored .env; service database settings from log-services/.env. */
export function settings() {
  const scoring = dotenv.parse(readFileSync(path.join(serverDir, ".env")));
  const service = dotenv.parse(readFileSync(path.join(workspace, "log-services", ".env")));
  return { scoring, service };
}

/** Run SQL against one database with an optional search_path. */
export async function sql(database: "scoring" | "service", statement: string, schema?: string) {
  const { scoring, service } = settings();
  const config = database === "scoring"
    ? { host: scoring.DB_HOST, port: Number(scoring.DB_PORT || 5432), user: scoring.DB_USER, password: scoring.DB_PASS, database: scoring.DB_NAME }
    : { host: service.LOG_SERVICE_DB_HOST, port: Number(service.LOG_SERVICE_DB_PORT || 5432), user: service.LOG_SERVICE_DB_USER, password: service.LOG_SERVICE_DB_PASSWORD, database: service.LOG_SERVICE_DB_NAME };
  if (!["127.0.0.1", "localhost"].includes(config.host)) throw new Error("E2E requires local PostgreSQL");
  const client = new pg.Client(config);
  await client.connect();
  try {
    if (schema) await client.query(`SET search_path TO "${schema}"`);
    return await client.query(statement);
  } finally { await client.end(); }
}

/** Pick an unused loopback port. */
async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => typeof address === "object" && address ? resolve(address.port) : reject(new Error("no port")));
    });
  });
}

/** Poll an HTTP endpoint until it answers 200. */
async function waitFor(url: string, headers: Record<string, string> = {}, seconds = 90) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try { if ((await fetch(url, { headers })).status === 200) return; } catch { /* not listening yet */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

/** Start a detached child whose output goes to a log file in the cache directory. */
function launch(name: string, command: string, args: string[], cwd: string, env: Record<string, string>): ChildProcess {
  const log = openSync(path.join(cacheDir, `${name}.log`), "w");
  const child = spawn(command, args, { cwd, env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...env }, stdio: ["ignore", log, log], detached: true });
  child.unref();
  return child;
}

/** Build the executables once: log-services binary and the backend's compiled output. */
export function buildAll() {
  mkdirSync(cacheDir, { recursive: true });
  execFileSync("go", ["build", "-trimpath", "-o", path.join(cacheDir, "log-services"), "./cmd/log-services"], { cwd: path.join(workspace, "log-services"), stdio: "inherit" });
  execFileSync("npm", ["run", "build"], { cwd: serverDir, stdio: "inherit" });
}

/** Create schemas, apply business migrations, bootstrap the admin, seed the shared event and start all processes. */
export async function startNode(spec: NodeSpec): Promise<NodeState> {
  const suffix = randomBytes(4).toString("hex");
  const state: NodeState = { ...spec, scoringSchema: `e2e_scr_${spec.name.toLowerCase()}_${suffix}`, serviceSchema: `e2e_svc_${spec.name.toLowerCase()}_${suffix}`,
    managementPort: await freePort(), peerPort: await freePort(), backendPort: await freePort(), frontendPort: await freePort(),
    managementToken: randomBytes(24).toString("hex"), frontendURL: "", backendURL: "", pids: [] };
  state.frontendURL = `http://${spec.host}:${state.frontendPort}/admin/v2`;
  state.backendURL = `http://${spec.host}:${state.backendPort}/v2`;
  await sql("scoring", `CREATE SCHEMA "${state.scoringSchema}"`);
  await sql("service", `CREATE SCHEMA "${state.serviceSchema}"`);
  const migrations = path.join(serverDir, "src/database/postgres/migrations");
  for (const entry of readdirSync(migrations, { withFileTypes: true }).filter(item => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name)))
    await sql("scoring", readFileSync(path.join(migrations, entry.name, "migration.sql"), "utf8").replaceAll('"public"', `"${state.scoringSchema}"`), state.scoringSchema);
  const { scoring, service } = settings();
  // Accounts and roles are not synchronized and peer data never creates them: every installation must hold the
  // same operator account IDs, or records stamped created_by/updated_by on one node cannot apply on another.
  const bcrypt = requireServer("bcrypt") as { hash(value: string, rounds: number): Promise<string> };
  await sql("scoring", `INSERT INTO roles(id,name,description,level) VALUES('${admin.roleId}','Super Administrator','E2E administrator',1);
    INSERT INTO users(id,name,username,password,roles_id) VALUES('${admin.userId}','E2E Administrator','${admin.username}','${await bcrypt.hash(admin.password, 10)}','${admin.roleId}')`, state.scoringSchema);
  await sql("scoring", `INSERT INTO events(id,external_id,name,arena) VALUES('${seedEvent}','e2e','E2E Championship',2)`, state.scoringSchema);

  const logServices = launch(`${spec.name}-log-services`, path.join(cacheDir, "log-services"), ["serve"], path.join(workspace, "log-services"), {
    LOG_SERVICE_DB_HOST: service.LOG_SERVICE_DB_HOST, LOG_SERVICE_DB_PORT: service.LOG_SERVICE_DB_PORT || "5432", LOG_SERVICE_DB_NAME: service.LOG_SERVICE_DB_NAME,
    LOG_SERVICE_DB_USER: service.LOG_SERVICE_DB_USER, LOG_SERVICE_DB_PASSWORD: service.LOG_SERVICE_DB_PASSWORD, LOG_SERVICE_DB_SSLMODE: "disable",
    LOG_SERVICE_DB_SCHEMA: state.serviceSchema, LOG_SERVICE_DB_MAX_CONNECTIONS: "4",
    LOG_SERVICE_HTTP_ADDRESS: `127.0.0.1:${state.managementPort}`, LOG_SERVICE_API_TOKEN: state.managementToken, LOG_SERVICE_SOURCE_ID: spec.id,
    LOG_SERVICE_SOURCE_DB_HOST: scoring.DB_HOST, LOG_SERVICE_SOURCE_DB_PORT: scoring.DB_PORT || "5432", LOG_SERVICE_SOURCE_DB_NAME: scoring.DB_NAME,
    LOG_SERVICE_SOURCE_DB_USER: scoring.DB_USER, LOG_SERVICE_SOURCE_DB_PASSWORD: scoring.DB_PASS, LOG_SERVICE_SOURCE_DB_SCHEMA: state.scoringSchema, LOG_SERVICE_SOURCE_DB_SSLMODE: "disable",
    LOG_SERVICE_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"), LOG_SERVICE_PEER_ENABLED: "true", LOG_SERVICE_PEER_HTTP_ADDRESS: `127.0.0.1:${state.peerPort}`,
    LOG_SERVICE_PEER_ALLOW_HTTP: "true", LOG_SERVICE_PEER_APPLY_ENABLED: "true", LOG_SERVICE_PEER_FORWARD_ENABLED: "true",
  });
  // NODE_ENV=e2e has no .env.e2e override file, so PORT and DB_SCHEMA set here are honoured.
  const backend = launch(`${spec.name}-backend`, process.execPath, ["dist/v2.js"], serverDir, {
    NODE_ENV: "e2e", PORT: String(state.backendPort), DB_SCHEMA: state.scoringSchema, LOG_SERVICE_URL: `http://127.0.0.1:${state.managementPort}`,
    LOG_SERVICE_API_TOKEN: state.managementToken, V2_CORS_ORIGINS: `http://${spec.host}:${state.frontendPort}`,
  });
  const frontend = launch(`${spec.name}-frontend`, process.execPath, [path.join(root, "node_modules/vite/bin/vite.js"), "--port", String(state.frontendPort), "--strictPort", "--host", spec.host], root, {
    VITE_ADMIN_V2_API_URL: state.backendURL,
  });
  state.pids = [logServices.pid!, backend.pid!, frontend.pid!];
  await waitFor(`http://127.0.0.1:${state.managementPort}/v1/status`, { Authorization: `Bearer ${state.managementToken}` });
  await waitFor(`${state.backendURL}/health`);
  await waitFor(`http://${spec.host}:${state.frontendPort}/`);
  return state;
}

/** Stop node processes and drop their disposable schemas. */
export async function stopNode(state: NodeState) {
  for (const pid of state.pids) { try { process.kill(-pid, "SIGTERM"); } catch { try { process.kill(pid, "SIGTERM"); } catch { /* already stopped */ } } }
  await new Promise(resolve => setTimeout(resolve, 1500));
  await sql("scoring", `DROP SCHEMA IF EXISTS "${state.scoringSchema}" CASCADE`).catch(() => undefined);
  await sql("service", `DROP SCHEMA IF EXISTS "${state.serviceSchema}" CASCADE`).catch(() => undefined);
}

export function saveState(state: StackState) { writeFileSync(statePath, JSON.stringify(state, null, 2)); }
export function loadState(): StackState { if (!existsSync(statePath)) throw new Error("E2E stack not started"); return JSON.parse(readFileSync(statePath, "utf8")); }
