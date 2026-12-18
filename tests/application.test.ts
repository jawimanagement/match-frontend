import { getJadwalTGR } from "../src/application/actions/dewan.ts";
import { getScoreSeni, getFinalScoreSeni } from "../src/application/actions/nilai.ts";
import weightActions from "../src/application/actions/admin/weight.ts";
import undianActions from "../src/application/actions/admin/undian.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { configureHttpClients, type HttpClient } from "../src/application/ports/http.ts";
import { loginAction, logoutAction } from "../src/application/actions/auth.ts";
import adminAuth from "../src/application/actions/admin/auth.ts";
import lotting from "../src/application/actions/admin/lotting.ts";
import { loadDataTable } from "../src/application/actions/dataTable.ts";

const calls: { method: string; path: string; body?: unknown }[] = [];
let reply: unknown;
let failure: unknown;
const client: HttpClient = {
  async get<T>(path: string) { calls.push({ method: "GET", path }); if (failure) throw failure; return { data: reply as T }; },
  async post<T>(path: string, body?: unknown) { calls.push({ method: "POST", path, body }); if (failure) throw failure; return { data: reply as T }; },
};
configureHttpClients({ scoring: async () => client, admin: async () => client });

test("authentication preserves API paths, bodies, and response envelopes", async () => {
  reply = { token: "token", info: { id: "user" } };
  const login = { username: "judge", password: "pin" };
  assert.equal(await loginAction(login), reply);
  assert.deepEqual(calls.pop(), { method: "POST", path: "auth/authWithAccessPin", body: login });
  await logoutAction({ id: "user", userLoginID: "session" });
  assert.deepEqual(calls.pop(), { method: "POST", path: "auth/logout", body: { id: "user", user_login_id: "session" } });
  await adminAuth.login({ ...login, remember: true });
  assert.deepEqual(calls.pop(), { method: "POST", path: "auth/login", body: { ...login, remember: true } });
});

test("battle and pool drawings keep distinct paths and identical payloads", async () => {
  reply = { success: true, message: "Saved" };
  const body = { groupID: ["a", "b"], detail: { kategoriId: "category", golonganId: "group", genderId: "gender", eventId: "event" } };
  await lotting.battle.save(body);
  assert.deepEqual(calls.pop(), { method: "POST", path: "draw/battle/save", body });
  await lotting.pool.save(body);
  assert.deepEqual(calls.pop(), { method: "POST", path: "draw/pool/save", body });
});

test("table queries retain pagination, search, filters, and envelope", async () => {
  reply = { data: { list: [{ id: "athlete" }], total: 12 } };
  const body = { limit: 10, offset: 10, columns: [], search: { column: "name", value: "A" }, filter: [{ column: "status", value: "1" }] };
  assert.equal(await loadDataTable("event/peserta/list", body), reply);
  assert.deepEqual(calls.pop(), { method: "POST", path: "event/peserta/list", body });
});

test("failed actions retain useful messages and original Error objects", async () => {
  failure = "Invalid PIN";
  await assert.rejects(loginAction({ username: "judge", password: "pin" }), /Invalid PIN/);
  failure = new Error("Offline");
  await assert.rejects(adminAuth.logout("user"), error => error === failure);
  failure = undefined;
});


test("weight and draw action aliases use the new API vocabulary", async () => {
  reply = { success: true, data: [], message: "Loaded" };
  await weightActions.all();
  assert.deepEqual(calls.pop(), { method: "GET", path: "weight/all" });
  await weightActions.editPorperties({ id: ["weight-id"], round: 3, min: null, sec: null });
  assert.equal(calls.pop()?.path, "weight/edit-properties");
  await undianActions.pool.remove("draw-id");
  assert.deepEqual(calls.pop(), { method: "POST", path: "draw/pool/delete", body: { id: "draw-id" } });
});


test("English category parameters preserve external scoring-service routes", async () => {
  reply = { success: true, data: {}, message: "Loaded" };
  const query = { eventID: "event", arena: "1", categoryID: "category" };
  await getJadwalTGR({ ...query, userID: "judge" });
  assert.deepEqual(calls.pop(), { method: "GET", path: "dewan/seni/monitor/event/1/category/judge" });
  await getScoreSeni(query);
  assert.deepEqual(calls.pop(), { method: "GET", path: "nilai/seni/get-score/event/1/category" });
  await getFinalScoreSeni(query);
  assert.deepEqual(calls.pop(), { method: "GET", path: "nilai/seni/get-final-score/event/1/category" });
});
