import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express, { Router } from "express";
import knex from "knex";
import type { ClientConfig } from "pg";
import { parseScoringChange, type ChangeFeed, type ChangeHandlers } from "../src/application/v2/change-feed";
import { registerChangeStream } from "../src/presentation/http/v2/change-stream";
import { createChangeListener } from "../src/infrastructure/v2/change-listener";
import { loadEnvironment } from "../src/infrastructure/config/load-environment";
import { postgresKnexConfig } from "../src/infrastructure/config/postgres";

const event = "01M80TQZZWD6H6T8Q3KF7XHY32";

/** Accept only bounded entity kinds and event IDs; anything else becomes a full refresh. */
test("change payload parser keeps metadata only and degrades unknown input to resync", () => {
  assert.deepEqual(parseScoringChange(`{"events":["${event}"],"kinds":["scores","match_schedule"]}`), { events: [event], kinds: ["scores", "match_schedule"] });
  for (const payload of ["not json", `{"events":[],"kinds":[]}`, `{"events":[],"kinds":["*"]}`, `{"events":["x"],"kinds":["scores"]}`, `{"events":[],"kinds":["DROP TABLE"]}`])
    assert.equal(parseScoringChange(payload), "resync", payload);
});

/** Stream authenticated SSE frames, reject parameters and end streams on shutdown. */
test("change stream sends ready, change and resync frames and closes cleanly", async t => {
  let handlers: ChangeHandlers | undefined;
  let unsubscribed = 0;
  const feed: ChangeFeed = { subscribe(next) { handlers = next; return () => { unsubscribed++; }; }, close: async () => undefined };
  const router = Router();
  let authorized = true;
  const streams = registerChangeStream(router, (_req, _res, next) => next(authorized ? undefined : Object.assign(new Error("denied"), { status: 401 })), feed);
  const app = express().use("/v2", router).use((error: { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => { res.status(error.status ?? 500).end(); });
  const server = createServer(app).listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const port = (server.address() as AddressInfo).port;
  /** Issue a GET and return its status and first body chunk handler. */
  const get = (path: string) => new Promise<{ status: number; headers: Record<string, unknown>; body: AsyncIterable<Buffer> & NodeJS.ReadableStream }>((resolve, reject) => {
    request({ host: "127.0.0.1", port, path }, res => resolve({ status: res.statusCode!, headers: res.headers, body: res })).on("error", reject).end();
  });
  assert.equal((await get("/v2/changes/stream?x=1")).status, 400);
  authorized = false;
  assert.equal((await get("/v2/changes/stream")).status, 401);
  authorized = true;
  const stream = await get("/v2/changes/stream");
  assert.equal(stream.status, 200);
  assert.match(String(stream.headers["content-type"]), /text\/event-stream/);
  let text = "";
  stream.body.setEncoding("utf8");
  stream.body.on("data", (chunk: string) => { text += chunk; });
  /** Wait for streamed text without consuming the stream through an async iterator (which destroys it). */
  const read = async (pattern: RegExp) => { for (let i = 0; i < 100 && !pattern.test(text); i++) await new Promise(resolve => setTimeout(resolve, 10)); assert.match(text, pattern); };
  await read(/event: ready/);
  assert.equal(unsubscribed, 0, "stream unsubscribed while still open");
  handlers!.change({ kinds: ["scores"], events: [event] });
  handlers!.resync();
  await read(/event: resync/);
  assert.match(text, new RegExp(`event: change\\ndata: \\{"kinds":\\["scores"\\],"events":\\["${event}"\\]\\}`));
  const ended = once(stream.body, "end");
  streams.closeAll();
  await ended;
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.ok(unsubscribed >= 1, "closed stream kept its subscription");
});

const live = process.env.V2_TEST_DATABASE === "1" ? test : test.skip;

/** Deliver real committed notifications and report resync after the listening connection is replaced. */
live("PostgreSQL change listener forwards notifications and resyncs after reconnect", async t => {
  loadEnvironment();
  const config = postgresKnexConfig(process.env);
  const db = knex(config);
  const feed = createChangeListener(config.connection as ClientConfig, () => undefined);
  t.after(async () => { await feed.close(); await db.destroy(); });
  const changes: unknown[] = [];
  let resyncs = 0;
  feed.subscribe({ change: change => changes.push(change), resync: () => { resyncs++; } });
  /** Poll until a condition holds or fail after a bounded wait. */
  const until = async (condition: () => boolean, message: string) => {
    for (let i = 0; i < 100 && !condition(); i++) await new Promise(resolve => setTimeout(resolve, 50));
    assert.ok(condition(), message);
  };
  // Wait until LISTEN is active by retrying a notification until one arrives.
  for (let i = 0; i < 40 && changes.length === 0; i++) {
    await db.raw("SELECT pg_notify('log_service_peer_changes', ?)", [`{"events":["${event}"],"kinds":["scores"]}`]);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.deepEqual(changes[0], { events: [event], kinds: ["scores"] });
  await db.transaction(async trx => { await trx.raw("SELECT pg_notify('log_service_peer_changes', ?)", [`{"events":[],"kinds":["draw"]}`]); throw new Error("rollback"); }).catch(() => undefined);
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(changes.some(change => (change as { kinds: string[] }).kinds.includes("draw")), false, "rolled-back notification delivered");
  await db.raw("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='scoring-webadmin-changes' AND pid<>pg_backend_pid()");
  await until(() => resyncs >= 1, "listener did not request a resync after losing its connection");
});
