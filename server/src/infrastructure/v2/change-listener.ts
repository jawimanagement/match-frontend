import { Client, type ClientConfig } from "pg";
import { parseScoringChange, type ChangeFeed, type ChangeHandlers } from "../../application/v2/change-feed";

const channel = "log_service_peer_changes";

/** Listen on one dedicated scoring connection and fan notices out to subscribers. Reconnects with backoff
 * and emits resync after any gap, because PostgreSQL does not replay notifications missed while disconnected. */
export function createChangeListener(connection: ClientConfig, log: (message: string) => void = console.warn): ChangeFeed {
  const subscribers = new Set<ChangeHandlers>();
  let client: Client | undefined;
  let closed = false;
  let connected = false;
  let delay = 1000;
  let timer: NodeJS.Timeout | undefined;

  /** Notify every subscriber without letting one failing stream affect the others. */
  function broadcast(send: (handlers: ChangeHandlers) => void) {
    for (const handlers of subscribers) {
      try { send(handlers); } catch { /* the stream adapter removes broken subscribers */ }
    }
  }

  /** Open the listening connection; on failure retry later and keep subscribers attached. */
  async function connect() {
    timer = undefined;
    if (closed || client || subscribers.size === 0) return;
    const next = new Client({ ...connection, application_name: "scoring-webadmin-changes" });
    client = next;
    next.on("notification", message => {
      if (message.channel !== channel) return;
      const parsed = parseScoringChange(message.payload ?? "");
      broadcast(handlers => parsed === "resync" ? handlers.resync() : handlers.change(parsed));
    });
    next.on("error", () => disconnect(next));
    next.on("end", () => disconnect(next));
    try {
      await next.connect();
      await next.query(`LISTEN ${channel}`);
      if (connected) broadcast(handlers => handlers.resync());
      connected = true;
      delay = 1000;
    } catch {
      log("Scoring change notifications are unavailable; retrying");
      disconnect(next);
    }
  }

  /** Drop a failed connection once, tell subscribers to refresh, and schedule a reconnect. */
  function disconnect(failed: Client) {
    if (client !== failed) return;
    client = undefined;
    void failed.end().catch(() => undefined);
    if (connected) broadcast(handlers => handlers.resync());
    if (!closed && !timer && subscribers.size > 0) {
      timer = setTimeout(() => void connect(), delay);
      timer.unref();
      delay = Math.min(delay * 2, 30000);
    }
  }

  return {
    /** Register a subscriber and start listening lazily with the first one. */
    subscribe(handlers) {
      subscribers.add(handlers);
      if (!client && !timer) void connect();
      return () => { subscribers.delete(handlers); };
    },
    /** Stop reconnecting and release the listening connection. */
    async close() {
      closed = true;
      if (timer) clearTimeout(timer);
      subscribers.clear();
      const current = client;
      client = undefined;
      await current?.end().catch(() => undefined);
    },
  };
}
