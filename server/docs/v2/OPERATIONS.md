# Local deployment, memory and audit operations

## 3 GB target and 10–20 devices

No Redis or additional cache service is required. Use `npm run start:v2` for the
smallest runtime: it imports no legacy MySQL composition root and caps V8 old-space
at 256 MiB. This is a JS heap cap, not an OS/container RSS cap. PostgreSQL has a
separate pool capped at five connections with no mandatory idle connections.
Lists are capped at 100 records, request JSON at 256 KB, and session/login maps
are bounded. Related entities are fetched by batched joins/whereIn queries.

An initial isolated integration run exercised 21 resources and cookie/audit flows
at about 133 MiB Node RSS, including test instrumentation. This is a small-fixture
measurement, not a 20-device business-load or full-system capacity guarantee.
The raw session status data for 10–20 sessions is only a few kilobytes; the
PostgreSQL working set, frontend tooling and log service are much larger factors.

A 3 GB Debian/WSL/macOS local environment is a reasonable target for this bounded
single-server design, but measure real datasets and score-write rates on the
actual device. Serve a production frontend build instead of running a development
bundler in a constrained deployment. Budget PostgreSQL and the separate log
service independently; avoid running unnecessary legacy MySQL services in v2-only
mode. Conservative PostgreSQL shared_buffers/work_mem settings and indexed queries
matter more than adding an external cache for 10–20 clients.

The migration adds common foreign-key/filter indexes and case-insensitive username
uniqueness. Participant list search joins athlete/team/weight metadata safely.
There are no unbounded “get everything” or arbitrary SQL identifier endpoints.
Use pagination; review query plans when adding business reports or larger datasets.

## Offline behavior

Runtime dependencies and Swagger JS/CSS are installed/bundled locally. The API,
JWT checks, refresh/login, canonical CRUD and audit can work without internet when
PostgreSQL and the log service are also local. The current development DB_HOST
still points to the previously configured VM: that setup requires a network path
to the VM. Merely running the API on localhost does not make a remote DB offline.

For deployment on Debian, WSL or macOS, set DB_* to the local PostgreSQL endpoint,
initialize secrets, run committed migrations, and bootstrap an administrator.
Distribute/install dependencies before going offline. Start the API after local
PostgreSQL becomes available. CRUD and authentication never call the Log Service.
Successful audit rows are captured by a database trigger into
`log_service_source_changes`, and the Go service reads them from there when it runs.
If the service is stopped, changes wait in that table. See [LOG_SERVICE.md](LOG_SERVICE.md).

## Audit guarantees and fallback handoff

Business create/update/delete and auth session writes include their success log
in the same PostgreSQL transaction. If logging fails the business write rolls
back. Failed repository operations are logged in a separate transaction after
rollback; invalid mutation DTOs are also recorded. CSRF/origin/permission rejection
before entering a write operation does not represent a committed business change.

Logs include actor_id, request_id, operation/status, reference table/key, timestamps,
and redacted before/after or attempted data. Passwords, token fields, cookies,
secrets and authorization data are removed recursively. User reads/JWTs omit
passwords entirely. Audit logs themselves have no generic write/delete endpoint.

When PostgreSQL cannot accept a failure record, a private append-only JSONL spool
is written to `server/var/v2-audit-fallback.jsonl` with mode 0600. This directory is
ignored by git. The file has an approximately 100 MiB guard; if it cannot be
written the request fails rather than reporting an unaudited success. Never spool
an event as “success” after its business transaction rolled back. Nothing replays
the fallback spool yet; synchronization uses the database outbox instead.

The future consumer must handle deduplication by audit id/request_id, ordering,
backpressure, disk retention/rotation and replay acknowledgement. Do not assume
exactly-once synchronization or use a default increment value as a cross-instance
version vector. Log snapshots may contain business/personal data; keep access
restricted to the application and its authorized synchronization service.

## Verification

- `npm test`: unit/architecture/legacy regression tests; remote v2 integration is
  skipped by default.
- `npm run test:v2`: live v2 integration in a uniquely named disposable PostgreSQL
  schema, including all entities, CSRF/origin checks, refresh reuse, revocation,
  audit rollback/failure redaction, local Swagger assets and cached-auth concurrency.
  The temporary schema is dropped afterward; canonical app records are untouched.
- `npm run pg:validate`, `npm run pg:migrate:status`, `npm run pg:migrate:diff`:
  inspect schema/history/drift without resetting the database.
- `tests/v2.log-service.test.ts`, `v2.peer-configuration.test.ts` and
  `v2.peer-progression.test.ts` cover the Log Service proxy and peer flows.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DB_*` | PostgreSQL connection for the v2 pool. |
| `PORT` | API port (3001 in development). |
| `V2_JWT_ACCESS_SECRET`, `V2_JWT_REFRESH_SECRET`, `V2_CSRF_SECRET` | Stable signing secrets, created by `npm run v2:init` in `.env.v2.local`. |
| `V2_CORS_ORIGINS` | Exact allowed frontend origins. |
| `V2_COOKIE_SECURE` | `true` only when serving HTTPS. |
| `LOG_SERVICE_URL`, `LOG_SERVICE_API_TOKEN` | Loopback URL and bearer token for the Go Log Service. |
| `V2_INSPECT` | `1` to attach a debugger in `dev:v2`. |
| `V2_BOOTSTRAP_USERNAME`, `V2_BOOTSTRAP_PASSWORD` | Optional inputs for `v2:bootstrap`. |

The local schema adds application indexes to the package model snapshot. The
case-insensitive username index is a PostgreSQL expression index, managed in SQL.
Preserve migration history; never use migrate reset on the VM database.
