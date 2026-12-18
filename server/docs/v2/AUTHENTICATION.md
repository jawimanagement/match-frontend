# Authentication and revocation

V2 uses the existing PostgreSQL `users`, `roles` and `user_login` tables in
`scoring_dev`; it does not create another database or reuse legacy MySQL logins.
Passwords use bcrypt cost 10. Unknown usernames also undergo a dummy comparison.
Usernames are unique case-insensitively, enforced by an index. Login is limited
to 30 attempts per minute per direct IP with a bounded 1,000-key in-memory map.
Do not enable Express trust proxy indiscriminately; configure a trusted proxy
explicitly if deploying behind one.

## Tokens and cookies

- Access JWT: HS256, fixed issuer/audience, 15-minute expiry, session ID and
  sanitized `user_info` (including roles_info.level). No password or password hash.
- Refresh JWT: separate signing secret/audience; fixed seven-day session lifetime,
  rotated on every refresh. Only SHA-256 token fingerprints are stored in the DB.
- Access/refresh cookies are HttpOnly, SameSite=Lax, with `/v2` and `/v2/auth` paths.
  They are not returned in JSON or written into localStorage. CSRF uses a separate
  readable cookie at `/` and an HMAC-bound X-CSRF-Token header. This lets the
  admin page at `/admin/v2` and Swagger at `/v2/docs/` both read it. An active
  session visiting `/auth/me` replaces the older `/v2`-scoped CSRF cookie
  without extending the session.
- For the requested local HTTP deployment, Secure is false. Set
  `V2_COOKIE_SECURE=true` only when actually serving HTTPS. HttpOnly controls
  JavaScript access; HTTP itself does not encrypt network traffic.
- Configure exact allowed origins in `V2_CORS_ORIGINS`. Browser API requests must
  include credentials. Use the same hostname/IP for frontend and API (ports may
  differ). Do not mix localhost with a LAN IP. For 10–20 devices, add the actual
  LAN frontend/API origins to the local config, then restart the API.

Unsafe browser requests are checked against allowed origins. Protected writes,
refresh and logout require the CSRF header. Login accepts JSON only, uses the
origin guard and is rate limited. Swagger supplies the CSRF header automatically.

## Current-user helper

Import `getCurrentUser` from `src/presentation/http/v2/current-user.ts` after the
v2 authentication guard. It exposes id, name, username, roles_id and roles_info,
including level. It never queries PostgreSQL. Do not use jwt.decode as an
authentication helper; JWT signatures, expiry, issuer/audience, schema and active
session are validated before req.auth is populated.

A complete permission matrix is deferred. User/role writes and log reads already
require super-admin level 1; session/user reads are scoped to the actor unless
level 1. Future event/arena/query policies belong in application policy/query
ports, using this verified actor instead of client-supplied user IDs.

## Session cache lifecycle (no Redis)

The cache stores only session ID, user ID, refresh expiry and a profile fingerprint,
not entire DB records. It is bounded at 1,000 active sessions, with at most 25 per
user; older sessions are revoked when that per-user limit is exceeded. All normal
protected requests validate JWTs and consult this cache, without a DB auth query.

On startup the cache is not ready. Active sessions/profile fingerprints are loaded
from PostgreSQL before protected requests can succeed. If PostgreSQL is down,
v2 authentication fails closed with 503 and retries initialization every 30 seconds;
the combined server's legacy /api can still start. The cache does not start empty
and blindly trust arbitrary JWTs after a restart.

Logout deletes its PostgreSQL session and invalidates cache state immediately.
User/password/role changes made through v2 delete affected sessions in the same
transaction as the change and successful audit; cache entries are removed after
commit. A restart reloads remaining sessions, so logged-out/revoked sessions do
not reappear. Authentication/account mutations are serialized within this API
process to avoid refresh/account-update cache races. All audited writes,
including session writes and business CRUD, also take the global PostgreSQL
advisory lock in `scoringTransaction`, so they commit one at a time; reads stay
concurrent.

Refresh locks the persisted session, compares its stored refresh fingerprint,
issues a new pair and records the change atomically. Reusing an old refresh token
revokes that session. Frontend clients must single-flight refresh calls: concurrent
use of the same old refresh token is intentionally treated as replay. There is no
silent grace window. Logout can use a valid refresh cookie when access expired.

## Boundaries

- This is a single-server cache design. Multiple API processes require shared
  invalidation/coordination before use; independent memory caches are not safe
  for immediate revocation. No Redis dependency is installed.
- Direct database writes or future sync services bypass in-process invalidation.
  They must revoke affected sessions and notify this API/restart it. Otherwise
  an existing access claim can remain valid until its 15-minute expiry.
- Secrets are stable in ignored `.env.v2.local`, or supplied through environment
  variables. Do not regenerate them at each startup. Changing secrets requires
  users to log in again. The initialization script never overwrites existing ones.
