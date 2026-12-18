import type { ChangeStreamApi, ChangeStreamHandlers, ScoringChange } from "@/application/v2/changes";

/** Minimal EventSource surface so tests can supply a fake. */
export interface EventSourceLike {
  readonly readyState: number;
  addEventListener(type: string, listener: (event: { data?: string }) => void): void;
  close(): void;
  onerror: ((event: unknown) => void) | null;
}
export type EventSourceFactory = (url: string, init: { withCredentials: boolean }) => EventSourceLike;

const CLOSED = 2;

/** Subscribe to the authenticated change stream with reconnect recovery. Every connection after the first, a planned
 * expiry, or a server resync triggers resync so missed notices are repaired by refetching. */
export function changeStreamApi(baseURL: string, create: EventSourceFactory | undefined = typeof EventSource === "undefined" ? undefined : (url, init) => new EventSource(url, init) as unknown as EventSourceLike,
  schedule: (run: () => void, ms: number) => () => void = (run, ms) => { const id = setTimeout(run, ms); return () => clearTimeout(id); }): ChangeStreamApi {
  return {
    subscribe(handlers: ChangeStreamHandlers) {
      if (!create) return () => undefined;
      let source: EventSourceLike | undefined;
      let cancelRetry: (() => void) | undefined;
      let stopped = false;
      let connections = 0;
      let delay = 5000;
      const url = `${baseURL.replace(/\/$/, "")}/changes/stream`;
      /** Open one stream; the browser retries transient network errors itself, HTTP errors close it. */
      const open = () => {
        cancelRetry = undefined;
        if (stopped) return;
        const current = create(url, { withCredentials: true });
        source = current;
        current.addEventListener("ready", () => {
          if (connections++ > 0) handlers.resync();
          delay = 5000;
        });
        current.addEventListener("change", event => {
          try {
            const change = JSON.parse(event.data ?? "") as ScoringChange;
            if (Array.isArray(change.kinds)) handlers.change({ kinds: change.kinds.filter(kind => typeof kind === "string"), events: Array.isArray(change.events) ? change.events : [] });
          } catch { handlers.resync(); }
        });
        current.addEventListener("resync", () => handlers.resync());
        current.addEventListener("expire", () => { current.close(); open(); });
        current.onerror = () => {
          if (current.readyState !== CLOSED || stopped || source !== current) return;
          // Rejected (for example an expired session): retry with backoff after the API refreshes cookies.
          cancelRetry = schedule(open, delay);
          delay = Math.min(delay * 2, 60000);
        };
      };
      open();
      return () => { stopped = true; cancelRetry?.(); source?.close(); };
    },
  };
}
