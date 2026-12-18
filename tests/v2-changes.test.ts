import assert from "node:assert/strict";
import { test } from "node:test";
import { prefixesForKinds, synchronizedResources } from "../src/application/v2/cache.ts";
import { changeStreamApi, type EventSourceLike } from "../src/infrastructure/api/v2/changes.ts";

/** Fake EventSource that records listeners and lets the test drive server events. */
class FakeSource implements EventSourceLike {
  static created: FakeSource[] = [];
  readyState = 0;
  closed = false;
  onerror: ((event: unknown) => void) | null = null;
  listeners = new Map<string, (event: { data?: string }) => void>();
  url: string;
  init: { withCredentials: boolean };
  constructor(url: string, init: { withCredentials: boolean }) { this.url = url; this.init = init; FakeSource.created.push(this); }
  addEventListener(type: string, listener: (event: { data?: string }) => void) { this.listeners.set(type, listener); }
  emit(type: string, data?: string) { this.listeners.get(type)?.({ data }); }
  close() { this.closed = true; this.readyState = 2; }
}

/** Map incoming kinds to their own and dependent prefixes, ignoring non-synchronized kinds. */
test("incoming change kinds map to synchronized and dependent query prefixes", () => {
  const prefixes = prefixesForKinds(["scores", "athletes", "users", "unknown"]);
  assert.ok(prefixes.includes("scores") && prefixes.includes("athletes") && prefixes.includes("participant"));
  assert.equal(prefixes.includes("users"), false);
  assert.equal(synchronizedResources.length, 17);
});

/** Reconnects and rejected streams recover with resync; unsubscribe stops everything. */
test("change stream adapter resyncs after reconnects and retries rejected streams", () => {
  FakeSource.created = [];
  const scheduled: (() => void)[] = [];
  const api = changeStreamApi("http://localhost:3001/v2/", (url, init) => new FakeSource(url, init), run => { scheduled.push(run); return () => undefined; });
  const changes: unknown[] = [];
  let resyncs = 0;
  const stop = api.subscribe({ change: change => changes.push(change), resync: () => { resyncs++; } });
  const first = FakeSource.created[0];
  assert.equal(first.url, "http://localhost:3001/v2/changes/stream");
  assert.equal(first.init.withCredentials, true);
  first.emit("ready");
  assert.equal(resyncs, 0, "first connection must not trigger a refresh");
  first.emit("change", `{"kinds":["scores"],"events":["01M80TQZZWD6H6T8Q3KF7XHY32"]}`);
  assert.deepEqual(changes, [{ kinds: ["scores"], events: ["01M80TQZZWD6H6T8Q3KF7XHY32"] }]);
  first.emit("ready");
  assert.equal(resyncs, 1, "browser reconnect did not resync");
  first.emit("resync");
  assert.equal(resyncs, 2);
  first.emit("expire");
  assert.ok(first.closed && FakeSource.created.length === 2, "expired stream was not reopened");
  const second = FakeSource.created[1];
  second.emit("ready");
  assert.equal(resyncs, 3);
  second.close();
  second.onerror?.({});
  assert.equal(scheduled.length, 1, "rejected stream was not retried");
  scheduled[0]();
  assert.equal(FakeSource.created.length, 3);
  stop();
  assert.ok(FakeSource.created[2].closed);
});
