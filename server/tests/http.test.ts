import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import { createHttpApp } from "../src/presentation/http/app";
import { createControllers } from "../src/presentation/http/controllers";
import { createAuthMiddleware } from "../src/presentation/http/middleware/auth";
import createRouter from "../src/presentation/http/routes";
import type { ApplicationServices } from "../src/application/services";
import type { HttpDependencies } from "../src/presentation/http/dependencies";

interface Route { path: string; methods: string[]; }
const original: Route[] = JSON.parse(readFileSync(path.resolve(__dirname, "../../tests/fixtures/routes.json"), "utf8"));
const expected: Route[] = [...original,
  ...original.filter(route => route.path.startsWith("/api/event/detail/")).map(route => ({ ...route, path: route.path.replace("/event/detail/", "/weight/") })),
  ...original.filter(route => route.path.startsWith("/api/lotting/")).map(route => ({ ...route, path: route.path.replace("/lotting/", "/undian/") })),
  ...original.filter(route => route.path.startsWith("/api/lotting/")).map(route => ({ ...route, path: route.path.replace("/lotting/", "/draw/") })),
];
function fixture() {
  const calls: { path: string; args: unknown[] }[] = [];
  const replies = new Map<string, unknown>();
  const failures = new Map<string, unknown>();
  replies.set("auth.findByTokenAndID", { id: "actor", name: "Admin", role_id: 1, email: "admin@example.test" });
  replies.set("auth.login", { user: { id: "session" }, token: "token" });
  function stub(route: string): unknown {
    return new Proxy(async (...args: unknown[]) => {
      calls.push({ path: route, args });
      if (failures.has(route)) throw failures.get(route);
      return replies.get(route);
    }, { get: (_target, key) => key === "then" ? undefined : stub(route ? `${route}.${String(key)}` : String(key)) });
  }
  const services = stub("") as ApplicationServices;
  const dependencies: HttpDependencies = {
    controllers: createControllers(services),
    middleware: createAuthMiddleware(services.auth, { sign: () => "valid", verify: token => { if (token !== "valid") throw new Error("Invalid token"); return { id: "account" }; } }),
  };
  return { dependencies, calls, replies, failures };
}

test("existing endpoint contracts are preserved and weight/undian aliases share their handlers", () => {
  const { dependencies } = fixture();
  const router = createRouter(dependencies);
  const routes: Route[] = [];
  interface Layer { route?: { path: string; methods: Record<string, boolean> }; handle: { stack?: Layer[] }; }
  function walk(stack: Layer[]) {
    for (const layer of stack) {
      if (layer.route) routes.push({ path: `/api${layer.route.path}`, methods: Object.keys(layer.route.methods) });
      else if (layer.handle.stack) walk(layer.handle.stack);
    }
  }
  walk(router.stack as Layer[]);
  assert.equal(routes.length, expected.length);
  assert.deepEqual(routes, expected);
});

test("HTTP responses, authorization, identity translation and error envelopes are preserved", async t => {
  const state = fixture();
  const app = createHttpApp(state.dependencies);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const payload = { username: "admin", password: "password", id: "record", teamsId: ["member"], limit: 5, offset: 10, columns: [], search: { column: "name", value: "A" } };
  async function request(url: string, method = "POST", auth: string | null = "valid") {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (auth) headers.Authorization = `Bearer ${auth}`;
    const response = await fetch(base + url, { method, headers, ...(method === "GET" ? {} : { body: JSON.stringify(payload) }) });
    return { status: response.status, body: await response.json() as { success: boolean; message: string; data?: unknown } };
  }
  await t.test("every captured route still reaches an application action", async () => {
    for (const route of expected) {
      const result = await request(route.path, route.methods[0].toUpperCase());
      assert.equal(result.status, 200, route.path);
      assert.equal(result.body.success, true, route.path);
    }
  });
  await t.test("login remains public and keeps its response message", async () => {
    const result = await request("/api/auth/login", "POST", null);
    assert.equal(result.status, 200);
    assert.equal(result.body.message, "You are logged in");
  });
  await t.test("missing and invalid tokens return 401 and 403", async () => {
    assert.deepEqual(await request("/api/event/all", "GET", null), { status: 401, body: { success: false, message: "Unauthorized: No token provided" } });
    assert.deepEqual(await request("/api/event/all", "GET", "invalid"), { status: 403, body: { success: false, message: "Invalid token" } });
  });
  await t.test("mutation actions receive an actor rather than an Express request", async () => {
    await request("/api/event/update");
    const call = state.calls.filter(call => call.path === "events.update").at(-1)!;
    assert.deepEqual(call.args, [payload, { id: "actor" }]);
  });
  await t.test("table pagination and search reach the application unchanged", async () => {
    await request("/api/event/list");
    const call = state.calls.filter(call => call.path === "events.list").at(-1)!;
    assert.deepEqual(call.args, [payload]);
  });
  await t.test("application errors keep the existing HTTP 400 envelope", async () => {
    state.failures.set("events.info", new Error("Event not found"));
    assert.deepEqual(await request("/api/event/info"), { status: 400, body: { success: false, message: "Event not found" } });
    state.failures.set("events.info", "unexpected");
    assert.deepEqual(await request("/api/event/info"), { status: 400, body: { success: false, message: "An unknown error occurred" } });
    state.failures.delete("events.info");
  });
  await t.test("unknown paths retain the JSON 404 response", async () => {
    assert.deepEqual(await request("/missing", "GET"), { status: 404, body: { success: false, message: "Page not found" } });
    assert.deepEqual(await request("/api/missing", "GET"), { status: 404, body: { success: false, message: "Page not found" } });
  });
});

test("importing HTTP construction does not initialize database adapters", () => {
  assert.ok(!Object.keys(require.cache).some(file => /knex(?:Main|Dewan)DB\.js$/.test(file)));
});
