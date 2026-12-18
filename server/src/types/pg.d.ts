// Narrow declarations for the pg features used directly (LISTEN for change notifications).
// Knex keeps using pg through its own client; @types/pg is intentionally not a dependency.
declare module "pg" {
  export interface ClientConfig {
    host?: string; port?: number; user?: string; password?: string; database?: string;
    ssl?: boolean | { rejectUnauthorized?: boolean }; connectionTimeoutMillis?: number; application_name?: string;
  }
  export interface Notification { channel: string; payload?: string; processId: number }
  export class Client {
    constructor(config?: ClientConfig);
    connect(): Promise<void>;
    query(text: string): Promise<unknown>;
    end(): Promise<void>;
    on(event: "notification", listener: (message: Notification) => void): this;
    on(event: "error", listener: (error: Error) => void): this;
    on(event: "end", listener: () => void): this;
  }
}
