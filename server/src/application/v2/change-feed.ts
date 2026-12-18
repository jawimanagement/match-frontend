/** Metadata-only notice that incoming synchronization committed changes to these entity kinds. */
export interface ScoringChange { kinds: string[]; events: string[] }

/** Subscriber callbacks; resync means notices may have been missed and every synchronized view should refresh. */
export interface ChangeHandlers { change(change: ScoringChange): void; resync(): void }

/** Port for committed incoming-change notices; it never carries row contents. */
export interface ChangeFeed {
  subscribe(handlers: ChangeHandlers): () => void;
  close(): Promise<void>;
}

const kindPattern = /^(\*|[a-z_]{1,40})$/;
const idPattern = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

/** Validate a raw notification payload; anything unexpected becomes a safe full refresh. */
export function parseScoringChange(payload: string): ScoringChange | "resync" {
  try {
    const value = JSON.parse(payload) as { kinds?: unknown; events?: unknown };
    const kinds = Array.isArray(value.kinds) ? value.kinds : [];
    const events = Array.isArray(value.events) ? value.events : [];
    if (kinds.length < 1 || kinds.length > 32 || events.length > 64) return "resync";
    if (!kinds.every(kind => typeof kind === "string" && kindPattern.test(kind))) return "resync";
    if (!events.every(event => typeof event === "string" && idPattern.test(event))) return "resync";
    if (kinds.includes("*")) return "resync";
    return { kinds: kinds as string[], events: events as string[] };
  } catch { return "resync"; }
}
