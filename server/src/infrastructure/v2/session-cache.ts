import type { SessionCache, SessionState } from "../../domain/v2/contracts";

export class MemorySessionCache implements SessionCache {
  ready = false;
  private readonly sessions = new Map<string, SessionState>();
  /** Drop expired entries on lookup so an old session cannot authorize a request. */
  get(id: string) {
    const value = this.sessions.get(id);
    if (value && value.expires_at <= Date.now()) {
      this.sessions.delete(id);
      return undefined;
    }
    return value;
  }
  /** Cache only the session metadata needed for token checks. */
  put(id: string, value: SessionState) {
    this.sessions.set(id, value);
  }
  /** Invalidate the supplied session without a database query. */
  remove(id: string) {
    this.sessions.delete(id);
  }
  /** Discard every cached session affected by an account change. */
  removeUser(userId: string) {
    for (const [id, value] of this.sessions)
      if (value.user_id === userId) this.sessions.delete(id);
  }
  /** Replace startup state from PostgreSQL and mark the cache ready. */
  replace(sessions: { id: string; value: SessionState }[]) {
    this.sessions.clear();
    for (const row of sessions) this.put(row.id, row.value);
    this.ready = true;
  }
  /** Prune expired entries before counting against the active-session cap. */
  size() {
    for (const id of this.sessions.keys()) this.get(id);
    return this.sessions.size;
  }
}
