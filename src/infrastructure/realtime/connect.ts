import ReconnectingWebSocket from "reconnecting-websocket";
import type { RealtimeConnection } from "@/application/ports/realtime";

export function connect(host: string): RealtimeConnection {
  const socket = new ReconnectingWebSocket(host);
  const connection: RealtimeConnection = {
    get readyState() { return socket.readyState; },
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send: data => socket.send(data),
    close: (code, reason) => socket.close(code, reason),
  };
  socket.onopen = () => connection.onopen?.();
  socket.onmessage = event => connection.onmessage?.(event);
  socket.onerror = event => connection.onerror?.({ message: event.message });
  socket.onclose = event => connection.onclose?.({ reason: event.reason });
  return connection;
}
