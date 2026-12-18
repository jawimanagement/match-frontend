/** The transport returns envelopes unchanged; application actions own endpoint contracts. */
export interface HttpResponse<T = unknown> {
  data: T;
}

export interface HttpClient {
  get<T = unknown>(url: string): Promise<HttpResponse<T>>;
  post<T = unknown>(url: string, body?: unknown): Promise<HttpResponse<T>>;
}

export interface HttpClients {
  scoring: () => Promise<HttpClient>;
  admin: () => Promise<HttpClient>;
}

let clients: HttpClients | undefined;

/** Called once by the application composition root before rendering screens. */
export function configureHttpClients(value: HttpClients): void {
  clients = value;
}

function getClients(): HttpClients {
  if (!clients) throw new Error("HTTP clients have not been configured");
  return clients;
}

export const getScoringClient = (): Promise<HttpClient> => getClients().scoring();
export const getAdminClient = (): Promise<HttpClient> => getClients().admin();
