/** Metadata-only notice that incoming synchronization committed changes to these entity kinds. */
export interface ScoringChange { kinds: string[]; events: string[] }

/** resync means notices may have been missed (reconnect, listener gap) and every synchronized view should refresh. */
export interface ChangeStreamHandlers { change(change: ScoringChange): void; resync(): void }

/** Live notices from the local backend; subscribe returns an unsubscribe function. */
export interface ChangeStreamApi { subscribe(handlers: ChangeStreamHandlers): () => void }
