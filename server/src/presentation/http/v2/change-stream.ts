import type { Router, RequestHandler, Response } from "express";
import type { ChangeFeed } from "../../../application/v2/change-feed";
import { ApiError } from "../../../domain/v2/contracts";

const maxStreams = 200;
const heartbeatMs = 25000;
const lifetimeMs = 10 * 60 * 1000;

/** Stream committed incoming-change notices to authenticated browsers as Server-Sent Events. Streams end after
 * ten minutes so the browser reconnects and the access cookie is verified again. */
export function registerChangeStream(router: Router, protectedRoute: RequestHandler, feed: ChangeFeed | undefined) {
  const open = new Set<Response>();
  router.get("/changes/stream", protectedRoute, (req, res, next) => {
    if (!feed) return next(new ApiError(503, "CHANGES_UNAVAILABLE", "Change notifications are not configured"));
    if (Object.keys(req.query).length) return next(new ApiError(400, "INVALID_REQUEST", "The change stream takes no parameters"));
    if (open.size >= maxStreams) return next(new ApiError(503, "CHANGES_BUSY", "Too many open change streams"));
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.flushHeaders();
    open.add(res);
    /** Write one SSE frame; a failed write ends the stream. */
    const send = (event: string, data: unknown) => { if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
    res.write("retry: 5000\n\n");
    send("ready", {});
    const unsubscribe = feed.subscribe({ change: change => send("change", change), resync: () => send("resync", {}) });
    const heartbeat = setInterval(() => { if (!res.writableEnded) res.write(": ping\n\n"); }, heartbeatMs);
    const expiry = setTimeout(() => { send("expire", {}); res.end(); }, lifetimeMs);
    heartbeat.unref(); expiry.unref();
    /** Release the subscription and timers exactly once. */
    const finish = () => { clearInterval(heartbeat); clearTimeout(expiry); unsubscribe(); open.delete(res); };
    // The response closes when the client disconnects; a GET request's own "close" fires right after its empty body.
    res.on("close", finish);
  });
  return {
    /** End every open stream so the HTTP server can finish shutting down. */
    closeAll() { for (const res of open) res.end(); open.clear(); },
  };
}
