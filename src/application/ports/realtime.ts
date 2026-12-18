export interface RealtimeConnection {
  readonly readyState: number;
  onopen: (() => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: { message: string }) => void) | null;
  onclose: ((event: { reason: string }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export const CONNECTION_OPEN = 1;
let connect: ((host: string) => RealtimeConnection) | undefined;
export function configureRealtimeConnection(factory: (host: string) => RealtimeConnection): void {
  connect = factory;
}
export function createRealtimeConnection(host: string): RealtimeConnection {
  if (!connect) throw new Error("Realtime connections have not been configured");
  return connect(host);
}
