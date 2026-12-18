# API v2: design, structure and rules of thumb

This guide describes the current implementation in `webadmin/server`, as of
2026-11-28. It is a maintenance guide, not a promise that every legacy UI workflow
has been ported. Read [API.md](API.md) for endpoint usage,
[AUTHENTICATION.md](AUTHENTICATION.md) for token/revocation behavior,
[OPERATIONS.md](OPERATIONS.md) for deployment and audit operations, and
[LOG_SERVICE.md](LOG_SERVICE.md) for the Log Service proxy, peer configuration
and the database change-capture outbox. The v2 admin frontend is described in
`webadmin/V2_IMPLEMENTATION.md`.

## Purpose and boundaries

V2 provides an independent HTTP API over the canonical PostgreSQL entities in
`@musthida/scoring-entities@1.0.17` (pinned exactly in both `server/package.json`
and `webadmin/package.json`). Its design separates HTTP handling, application
actions and persistence, while sharing routine CRUD plumbing across resources.

- `/api` retains the legacy MySQL contracts and workflows.
- `/v2` uses PostgreSQL and canonical English entity names and fields.
- Legacy frontend screens keep their own client. The v2 admin workspace at
  `/admin/v2` uses a separate Axios client under `src/infrastructure/api/v2/`.
- `/v2/log/service/*` is a level-1 proxy to the separate Go Log Service; it holds
  no replication logic itself.
- Silat enum values such as `tanding` remain domain codes, even when files,
  types and fields use English names.
- Public business endpoints under `/v2/public/*` are reserved for later design.
- Local operation needs no Redis or cloud API. Offline operation also requires
  PostgreSQL and any required companion services to be reachable locally.

## Where the implementation lives

Paths below are relative to `webadmin/server`.

- `src/v2.ts`: PostgreSQL-only HTTP process and graceful shutdown.
- `src/index.ts`: combined server entry point for legacy `/api` and `/v2`.
- `src/main/v2.ts`: composition root; constructs adapters, use cases, router,
  session cache and audit writer, and initializes authentication state.
- `src/domain/v2/contracts.ts`: principal/user types, audit context, query
  contract, session-cache interface and application errors.
- `src/application/v2/entities.ts`: generic create, update, delete, detail,
  collection and datatable use cases, plus their narrow repository ports.
- `src/application/v2/auth.ts`: authentication use cases and authentication port.
- `src/application/v2/audit.ts`: failure-audit port used by HTTP validation.
- `src/application/v2/relationships.ts` defines typed match, team, verification
  and winner rules with narrow read ports.
- `src/application/v2/draw/`: `save-draw-group.ts` (`SaveDrawGroup`: single and
  batch bracket saves) and `list-draw.ts` (`ListDrawGroups`, `ListDrawAthletes`,
  `ListDrawCandidates`, `GetDrawBracket`).
- `src/application/v2/match/`: one port type per workflow: `assign-schedule.ts`
  (`AssignSchedule` class), and function types `BulkAssignSchedule`,
  `AssignBulkDateSession`, `GenerateSchedule`, `StartMatch`, `FinishMatch`.
- `src/application/v2/log-service.ts`, `peer-configuration.ts`: level-1 use cases
  over the Log Service port. See [LOG_SERVICE.md](LOG_SERVICE.md).
- `src/domain/v2/draw-bracket.ts`: pure bracket validation (feeder graph, byes,
  round-order numbering).
- `src/domain/v2/generate-schedule.ts`: pure schedule planner (manual, range and
  randomized modes, rest-gap warnings).
- `src/domain/v2/finish-match.ts`: pure finish result (`finishMatchResult`).
- `src/domain/v2/weight.ts`: category label formatting (`weightDomain`).
- `src/infrastructure/v2/repository.ts`: PostgreSQL entity adapter, safe queries,
  batched relation hydration and audited write transactions.
- `src/infrastructure/v2/relationship-validation.ts` parses relationship fields
  from the merged write row and binds validation reads to the write transaction.
- `src/infrastructure/v2/transaction.ts`: `scoringTransaction`, the required
  wrapper for every audited write (global advisory lock; see Concurrency below).
- `src/infrastructure/v2/draw/`: `save-draw-group.ts` (transactional bracket
  save), `list-draw.ts`, `placement-query.ts`, `team-eligibility.ts`
  (`drawTeamQuery`: membership and min/max athlete eligibility).
- `src/infrastructure/v2/match/`: one transactional adapter per workflow:
  `assign-schedule.ts`, `bulk-assignment.ts`, `bulk-date-session.ts`,
  `generate-schedule.ts`, `start-match.ts`, `finish-match.ts`, and
  `record-call.ts` (used by the repository for `POST /match/calls`).
- `src/infrastructure/v2/list-query.ts`: shared join-aware list query builder.
- `src/infrastructure/v2/log-service.ts`: loopback client for the Go service.
- `src/infrastructure/v2/auth.ts`: bcrypt, signed tokens, session persistence,
  token rotation and cache initialization.
- `src/infrastructure/v2/audit.ts`: transactional success logs, separate failure
  logs, credential redaction and local fallback spool.
- `src/infrastructure/v2/session-cache.ts`: bounded-by-caller session map.
- `src/infrastructure/v2/security-lock.ts`: process-local mutex for authentication
  and account mutations.
- `src/infrastructure/v2/config.ts`: token secrets, allowed origins and lifetimes.
- `src/infrastructure/database/knexPostgresDB.ts`: shared PostgreSQL connection
  pool and current SQL debugging output.
- `src/shared/v2/resources.ts`: resource registry, canonical schemas, writable
  DTOs, routes, query-column allowlists and managed/system flags.
- `src/shared/v2/errors.ts`: PostgreSQL error mapping without raw SQL details.
- `src/shared/v2/competition-schemas.ts`: Zod bodies for draw, assignment,
  bulk date/session and start-match workflows (`workflowId` = ULID).
- `src/shared/v2/draw-list-query.ts`, `list-query.ts`: allowlisted columns for
  draw group and candidate lists. `draw-read-schemas.ts` re-exports package
  read schemas.
- `src/shared/v2/log-service.ts`, `database-integrations.ts`,
  `peer-configuration.ts`: Log Service request/response schemas.
- `src/shared/v2/config.ts`: `V2Config` type.
- `src/presentation/http/v2/router.ts`: routing, HTTP validation, authentication,
  CSRF/origin guards, authorization checks, responses and request logs.
- `src/presentation/http/v2/current-user.ts`: verified current-user helper.
- `src/presentation/http/v2/query.ts`: bounded, allowlisted query parsing.
- `src/presentation/http/v2/openapi.ts`: Swagger/OpenAPI generation.
- `src/presentation/http/v2/peer-configuration.ts`, `peer-openapi.ts`: peer
  routes and their Swagger entries.
- `src/database/postgres/`: reviewed Prisma snapshot and SQL migration history:
  `20261107000000_initial_entities`, `20261107010000_v2_indexes`,
  `20261108000000_draw_schedule_fields`, `20261108010000_match_type_defaults`,
  `20261108020000_draw_group_scope`, `20261114000000_event_schedule_number_index`,
  `20261114010000_pool_schedule_number`, `20261122000000_log_delivery`.
- `scripts/dev-v2.mts`: development compiler/server watchers and optional debugger.
- `tests/v2.unit.test.ts`, `tests/v2.integration.test.ts`: v2 checks.
- `tests/v2.log-service.test.ts`, `v2.peer-configuration.test.ts`,
  `v2.peer-progression.test.ts`: Log Service proxy and peer behavior.
- `tests/architecture.test.ts`: import-boundary and inner-layer contract checks.

## Dependency direction

Domain contracts do not import Express, Knex, bcrypt or JWT libraries.
Application use cases depend on domain contracts and small injected ports;
framework implementations stay outside them. The entities package supplies model
and repository contracts, rather than a ready-made API service.

Presentation validates and translates HTTP input, then calls application use
cases. Infrastructure implements the ports using PostgreSQL and other libraries.
Presentation does not import infrastructure directly. The composition root is
allowed to import both and wire them together.

The shared registry is intentionally used by routing, persistence and Swagger.
It must not grow into a place for request handling, SQL execution or business
workflows. The existing architecture test checks structural imports; it cannot
prove that business rules are placed correctly.

## What “repository” and “use case” mean here

There is currently one generic repository factory, `createEntityRepository`,
configured with a resource definition, verified principal, audit context, audit
writer and session cache. There is not a repository class/file for each entity.
The factory returns the CRUD/detail/query methods consumed by the use cases.

Each generic use case receives only the method it needs. For example,
`CreateEntity<T>` receives `Pick<WriteRepository<T>, "save">`, while
`GetEntity<T>` receives `Pick<ReadRepository<T>, "getById">`. The generic
`WriteRepository` and `ReadRepository` contracts come from the package.
Application-owned query ports supplement package contracts that lack listing.

The generic use cases are deliberately thin: they currently delegate to the
adapter. They provide a consistent application boundary, but do not implement
complex tournament workflows. `MatchScheduleWritePort` is an available narrow
entity-specific type alias, not a separate schedule service.

Use generic CRUD for an independent record operation. Use a dedicated workflow
for actions such as saving brackets, scheduling, starting or finishing a match,
or bulk edits. Such an action may update multiple records and enforce rules that
one generic row update cannot express.

Dedicated workflows already in place follow one shape:

- **Application** declares the port: either a class with an injected port
  (`SaveDrawGroup`, `AssignSchedule`) or a plain function type (`FinishMatch`,
  `StartMatch`, `GenerateSchedule`, `BulkAssignSchedule`, `AssignBulkDateSession`).
- **Domain** holds the pure rule when there is one (`finishMatchResult`,
  `generate-schedule.ts`, `draw-bracket.ts`).
- **Infrastructure** implements the whole action in one `scoringTransaction`:
  lock the event row, lock affected rows, apply the domain rule, write, write
  success audits. On error it maps the error and writes a failure audit.
- **Presentation** validates the body (usually with a package schema such as
  `finishMatchRequestSchema`), checks CSRF and calls the port.
- **Composition root** (`src/main/v2.ts`) passes `createX(postgresDB, audit)`
  into `createV2Router`.

Generic CRUD rejects updates and deletes of generated match and draw rows, so
bracket links can only change through these workflows.

## Request and write flow

1. The router assigns a request ID, registers a completion log, and applies
   origin/body/cookie handling.
2. Protected routes verify the access JWT and consult the active-session cache.
   Ordinary authentication does not query PostgreSQL on every request.
3. Writes check CSRF and current authorization rules. Body/query validation
   rejects unknown fields and unsupported query identifiers.
4. The HTTP handler supplies server-owned identity/audit fields and invokes a
   use case through its repository port.
5. The PostgreSQL adapter validates relationships, locks the existing row for
   update/delete and persists the change in a transaction.
6. A success audit record is inserted in the same transaction. Both commit
   together; failure to audit rolls the write back.
7. User/role mutations revoke persisted sessions as part of their transaction,
   then invalidate affected cached sessions after commit.
8. A failed repository operation is recorded separately after rollback. If that
   failure log cannot reach PostgreSQL, it is appended to the private local spool.
9. The handler returns the response envelope; the request logger
   prints method, path, status and elapsed time when the response finishes.

Validation failures on generic mutations are also audited. Rejections before a
write operation, such as invalid CSRF or missing permissions, are not a complete
security-event audit stream. If that stream is needed, design it explicitly.

## Rules of thumb for changes

### Models and naming

- Reuse canonical package schemas/types. Avoid creating a second, subtly
  different copy of an entity in the server.
- Define separate write/read DTOs when needed. A hydrated read model is not
  automatically an appropriate write payload.
- Preserve `participant_team_id` and `match_schedule_id` semantics. An athlete ID
  and a team ID are different identities; do not translate between them by renaming.
- Resolve component families using `weight.category_info.code`, rather than
  hardcoded category UUIDs. Keep legacy compatibility at a named boundary.
- Keep IDs, actor identity, audit timestamps, increments, verification identity
  and bracket placement links server-controlled. Validate draw scope against the
  participant team.

### Business rules and authorization

- Put new workflow rules in application use cases or pure domain functions.
  Keep SQL and row locks in infrastructure, and response formatting in presentation.
- Use `getCurrentUser(req)` only after the authentication guard. Pass the verified
  actor or an explicit actor context into use cases; never trust a submitted actor ID.
- Use `roles_info.level` as an input to a policy, not as a replacement for a
  permission matrix. Scope queries before fetching/paginating, not after reading
  a page of unauthorized data.
- Keep `logs` read-only and sessions auth-managed. Do not expose generic writes
  to these resources to simplify a new screen.
- Keep multi-record business actions atomic. If generic CRUD is insufficient,
  introduce a transaction-aware port/use case rather than chaining HTTP calls.

### Persistence and queries

- Use bound values and allowlisted identifiers. Never pass a request's sort,
  column, table or operator directly into SQL/raw fragments.
- Keep collections paginated. Current defaults are 25 records, maximum 100;
  “all” means a bounded collection, not the entire database.
- Batch related reads; avoid one relationship query per result row. Queries on
  one transaction connection run sequentially; independent pooled reads may run
  concurrently.
- Keep the pool small until measured load justifies increasing it. More database
  connections do not automatically improve throughput on a 3 GB host.
- Add a reviewed migration for schema/index changes. Never rewrite applied SQL
  or reset the deployment database to make a local schema match.
- Read the package changelog/schema when upgrading. A compatible npm range does
  not prove that field, enum or relationship changes are safe for stored data.

### Authentication and auditing

- Never return a password/hash in JSON, JWT claims or hydrated user records.
- Keep signing secrets stable and private. Do not regenerate them on restart.
- Refresh calls must be single-flight per session: old-token reuse revokes it.
- Revoke affected sessions when changing identity/password/roles. Cache changes
  must respect transaction outcomes.
- Treat audit failure as write failure. Do not return success for rolled-back work.
- Redact credentials before recording attempts/snapshots. Audit data still contains
  business/personal information and needs access controls and retention planning.
- Do not treat console SQL/request logs as the durable audit or synchronization
  source. Do not put credentials in query strings.

## Current concerns and deliberate limitations

### Generic adapter size and type precision

`repository.ts` combines query building, hydration, identity protections and
persistence. Its `Entity` contract is an ID plus a
record of unknown fields; casts and runtime schemas provide much of its safety.
This reduces duplication but offers less compile-time precision than typed
per-feature repositories.

As workflows grow, extract feature-specific adapters/use cases and pure policies.
The extracted relationship rules use typed field selections and a read port.
Account protections still live in the repository, and authorization lives partly
in the router. Domain `ApiError` carries an HTTP status.

### Concurrency and read consistency

Every audited write runs in `scoringTransaction`
(`src/infrastructure/v2/transaction.ts`). It first takes
`pg_advisory_xact_lock(684261935)` with a 5-second lock timeout, returning
`503 SCORING_WRITE_BUSY` when it cannot get the lock. A `BEFORE INSERT` trigger on
`logs` takes the same lock as a safety net. The result is that **all v2 writes
are serialized in PostgreSQL**, so the change-capture outbox records changes in
commit order. Reads stay concurrent. Long write transactions (such as a Log
Service initialization) delay every other write. New audited writes must use
`scoringTransaction`, not `db.transaction`.

Row locks and foreign keys protect individual writes, but there is no general
client version/precondition check. Concurrent edits can overwrite earlier edits;
an increment field alone is not optimistic concurrency control. Cross-record
rules may need additional locks/constraints in dedicated workflows.

List totals and rows are fetched separately and may observe changes between
queries. Offset pagination is bounded but can become expensive and shift under
concurrent writes. Consider cursor pagination or snapshot consistency when a
specific workload requires it. There is no generic idempotency-key contract yet.

### Permissions and public access

Business entities currently require authentication without a complete event/arena
permission matrix. Identity management/log access have additional restrictions;
non-admin user/session reads are scoped. Complete the matrix before assuming
multi-tenant or event-level isolation. Future public endpoints need separate DTOs
and policies, especially for user data.

### Session cache and process topology

The design targets one API process. Session metadata is loaded from PostgreSQL
at startup, with up to 1,000 active sessions and 25 per user. The map and security
mutex are process-local; they do not coordinate multiple workers/instances.
Direct SQL or synchronization changes bypass immediate cache invalidation.
See [AUTHENTICATION.md](AUTHENTICATION.md) before changing deployment topology.
One current edge case: login removes evicted sessions from the cache before its
database transaction commits. If a later step rolls back, those sessions can
remain persisted but absent from the cache. Move those evictions after commit
when revisiting session writes.

### Audit fallback and synchronization

The JSONL fallback records failed operations when database logging is unavailable;
it is not an offline write queue and does not make unavailable PostgreSQL writes
succeed. The approximately 100 MiB size check is not a strict concurrent disk quota.
File permissions do not by themselves guarantee power-loss durability.

Successful audit rows on synchronized business tables are captured by the
`log_service_capture` trigger into `log_service_source_changes`, a transactional
outbox that the Go Log Service polls and delivers (see
[LOG_SERVICE.md](LOG_SERVICE.md)). Users, roles, sessions and logs are not in that
table list. The JSONL fallback spool is still not replayed by anything. Parent
actions may delete related sessions without separate per-session audit records.
If consumers need every child mutation, define that event contract first.

### Logging, memory and offline operation

The HTTP completion logger runs for v2 requests and excludes query strings,
bodies and cookies. The current PostgreSQL query listener is separate and prints
SQL bindings without that redaction or a development-only guard. Bindings can
contain credentials or personal data; restrict/redact that debugging output
before distributing a deployment or collecting its console logs.

The v2-only runtime avoids legacy MySQL composition and caps V8 old-space at
256 MiB in `start:v2`; this is not a total process/system memory limit. Development
compiler watchers use additional memory. The recorded 133 MiB integration-process
RSS and 20-request smoke check are not full-system capacity guarantees.

The current development database is on a VM. Running the API locally does not
make that database available without a network. Install dependencies beforehand,
use a production frontend build, and deploy PostgreSQL locally for offline use.

## Adding a resource or feature

1. Decide whether it is record CRUD or a workflow with its own rules and atomicity.
2. Review the package model and add a migration if persistence needs to change.
3. For routine CRUD, register the resource and its explicit writable/queryable
   fields. Review nested route order so `/:id` cannot swallow another resource.
4. Add relation hydration and database checks where needed. For a workflow,
   introduce narrow ports and a dedicated use case instead of enlarging CRUD flags.
5. Apply verified actor policies and audit the complete action, including failures.
6. Keep Swagger aligned with actual DTOs/routes. Generated documentation reduces
   duplication but does not validate undocumented workflow semantics by itself.
7. Run relevant checks and update this guide and `webadmin/TODOS.md` when a
   boundary or limitation changes.

## Code patterns to follow

These examples are short excerpts and templates. Names such as `def`, `deps`,
`db` and `audit` refer to the injected dependencies in the files named below.
Copy the boundary and behavior of each pattern; keep the surrounding validation,
authorization and error handling from the referenced implementation.

### 1. Describe a function by its contract

Place a short comment immediately above each named function or method. Explain
what the caller can rely on, especially side effects, scope, or assumptions that
are not visible in the signature. For a route or transaction callback, describe
its job immediately above the registration or transaction. Small inline `map`
and `filter` expressions can speak for themselves.

```ts
/** Read sanitized claims populated by the auth guard; never query storage here. */
export function getCurrentUser(request: Request): UserInfo {
  const principal = (request as V2Request).auth;
  if (!principal) throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  return principal.user_info;
}
```

### 2. Register an entity and validate its write DTO

In `src/shared/v2/resources.ts`, start with the package schema. The registry
derives routes, allowed columns and editable fields. When read and write shapes
differ, supply an explicit input schema, as `weight` does for foreign keys.

```ts
// Build an entry to include in resources. Reuse the package's category fields.
const categoryResource = resource("category", "/category", e.categoryModelSchema);

// Inside the HTTP mutation handler. Update requires the ID in the body.
const input = writeInput(def, method === "put").parse(req.body);
const id = method === "post" ? ulid() : String(input.id);
```

The router supplies audit fields afterward. Do not add `id`, `created_by` or
other server-owned values to the client-editable shape just to make a form submit.

### 3. Keep the use-case port narrow

In `src/application/v2/entities.ts`, `Pick` the package methods the action needs.
The constructor receives the port, so callers can supply PostgreSQL or a fake.

```ts
import type { WriteRepository } from "@musthida/scoring-entities";

type CreatePort<T> = Pick<WriteRepository<T>, "save">;

class CreateEntity<T> {
  /** Depend on save without requiring update, delete or query methods. */
  constructor(private readonly repo: CreatePort<T>) {}

  /** Persist one validated entity through the configured adapter. */
  execute(input: T) {
    return this.repo.save(input);
  }
}
```

For a new workflow, define a port around the required transaction rather than
calling generic CRUD repeatedly. `FinishMatch` is the reference implementation.

```ts
// src/application/v2/match/finish-match.ts: the port is a function type.
export type FinishMatch = (input: FinishMatchRequest, context: AuditContext) => Promise<FinishMatchResult>;

// src/infrastructure/v2/match/finish-match.ts (abridged)
export function createFinishMatch(db: Knex, audit: AuditWriter): FinishMatch {
  return async (input, context) => {
    try {
      return await scoringTransaction(db, async trx => {
        // Lock the event first so start/finish serialize within an event.
        await trx("events").where({ id: eventId }).forUpdate().first("id");
        const before = await trx("match_schedule").where({ id }).forUpdate().first();
        const result = finishMatchResult(before, input); // pure domain rule
        // ...validate and update next_match_schedule_id / next_corner, audit it...
        await trx("match_schedule").where({ id }).update(result);
        await audit.success(trx, "match_schedule", id, "update", { action: "finish_match", before, after }, context);
        return { id, status: result.status, winner: result.winner, next_match_schedule_id, next_corner };
      }, "execution");
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure("match_schedule", id, "update", { action: "finish_match", attempted: input }, context, mapped.code);
      throw mapped;
    }
  };
}
```

When peer progression is installed and enabled (the
`log_service_peer_local_control` table and peer schema version 3 or higher),
finish skips the direct next-corner write and lets the database projection
advance the winner inside the same commit.

### 4. Bind the adapter at the composition root

In `src/main/v2.ts`, resolve the verified principal once and pass its ID and
the request ID to the repository. Application methods do not receive `Request`.

```ts
// Inside the dependencies passed to createV2Router.
/** Bind this adapter to the request's verified actor and audit context. */
repository: (def, request) => {
  const principal = getPrincipal(request);
  const context = {
    actor_id: principal.user_info.id,
    request_id: (request as V2Request).requestId!,
  };
  return createEntityRepository(postgresDB, def, principal, context, audit, cache);
},
```

### 5. Guard the route and hand off to the use case

In `src/presentation/http/v2/router.ts`, register the guard before the handler.
The current-user route demonstrates a protected read with no database query:

```ts
router.get(
  "/auth/me",
  protectedRoute,
  // Use the claims attached by protectedRoute; wrap forwards handler errors.
  wrap((req, res) => success(res, getCurrentUser(req))),
);
```

For a write, check session-bound CSRF and resource authorization before invoking
the mutation. Use `context(req)` to correlate failures and `wrap` to route them
to the shared error mapper. With cookies, browser requests include credentials.

When adding a dedicated route outside the resource registry, document it explicitly
in `buildOpenApi`. OpenAPI paths are relative to `/v2`. For example, this excerpt
from the current-user operation reuses its sanitized response component:

```ts
paths["/auth/me"] = {
  get: {
    tags: ["Authentication"],
    summary: "Current verified user",
    security: [{ accessCookie: [] }],
    responses: { "200": response(ref("UserInfo")), ...errors },
  },
};
```

For a dedicated mutation, also document the write DTO, CSRF header, response
status and known errors. Use the same schema as the route's parser.

### 6. Validate query identifiers and batch relation reads

Use `parseQuery(req.query, def)` before passing a query to a use case. The adapter
maps validated identifiers through `def.queryColumns`, applies the actor's scope,
and uses Knex bindings for values. Prefer a stable ID tie-breaker for pagination.

```ts
// Inside the PostgreSQL repository, after validation and actor scoping.
const rows = await query(params)
  .orderBy(def.queryColumns[params.sort], params.direction)
  .orderBy(`${def.table}.id`, "asc")
  .limit(params.limit)
  .offset(params.offset)
  .select(`${def.table}.*`);
return hydrate(db, def.table, rows);
```

`hydrate` collects distinct relation IDs, loads each related table in a batch,
indexes the results by ID, and assembles the response in memory. Never pass user
input into `def.table` or concatenate a request value into raw SQL.

### 7. Commit the change and success audit together

This simplified create pattern mirrors `writeLocked` in the PostgreSQL adapter.
`persisted` is an explicit projection of validated writable and server-owned
columns. `input` is the attempted payload, and the audit writer redacts it.

```ts
try {
  // Business row and success record must commit or roll back together.
  // Always use scoringTransaction, never db.transaction, for audited writes.
  await scoringTransaction(db, async (trx) => {
    await trx(def.table).insert(persisted);
    await audit.success(trx, def.table, input.id, "create", { after: persisted }, context);
  });
} catch (error) {
  const mapped = databaseError(error);
  await audit.failure(def.table, input.id, "create", { attempted: input }, context, mapped.code);
  throw mapped;
}
```

For updates/deletes, fetch the previous row with `forUpdate()` inside the
transaction. Keep database-dependent checks inside that same transaction.
Invalidate related session cache entries after the relevant write commits.

For relationship checks on create or update, parse the fields the rule uses from
the merged row. Give the validator a transaction-bound read port. For example,
both weight verification and winner writes call `validateTeamWeight`. Winner
writes reuse the team it returns to check event and contingent ownership.

```ts
// Inside the write transaction, after merging the stored row with the input.
await validateWriteRelationships(trx, def.table, data);
```

This also validates callers that invoke the repository outside HTTP. Missing
references are handled by PostgreSQL foreign keys and the shared error mapper.

### 8. Keep console output separate from audit data

The HTTP logger registers a completion callback early so rejected requests are
also visible. Capture the path before routing modifies the URL; omit query strings.

```ts
const started = performance.now();
const path = req.originalUrl.split("?")[0];
// Capture the final HTTP outcome after the handler and any SQL have finished.
res.once("finish", () => {
  const elapsed = (performance.now() - started).toFixed(1);
  console.log(`[HTTP] ${req.method} :: ${path} :: ${res.statusCode} :: ${elapsed} ms`);
});
```

This is an operator/debugging signal. Keep durable business events in `logs`,
with a request ID and sanitized payload, rather than scraping terminal output.

### 9. Add a migration and verify a failure case

Create a new migration instead of changing applied history. This example from
`20261107010000_v2_indexes` supports filtering schedules by event and arena/date:

```sql
BEGIN;
CREATE INDEX match_schedule_event_arena_date_idx
  ON match_schedule (events_id, arena, date);
COMMIT;
```

Update the local Prisma snapshot where it can represent the change. Check
`pg:validate` and `pg:migrate:diff` in a suitable environment. Verify behavior
against a disposable schema rather than resetting the application database.

The v2 integration test injects a failed success audit and then checks that the
entity was never committed. A representative excerpt using its test fixtures:

```ts
const rejectingAudit = new AuditWriter(db);
/** Simulate an audit insert failure while leaving real PostgreSQL writes in place. */
rejectingAudit.success = async () => { throw new Error("audit unavailable"); };
const repo = createEntityRepository(db, eventResource, principal, context, rejectingAudit, cache);

await assert.rejects(repo.save(eventInput));
assert.equal(await db("events").where({ id: eventInput.id }).first(), undefined);
```

For new endpoints, test what a caller relies on: status, sanitized response,
actor scope, database state on failure, and any revocation or audit side effects.

## Verification and development

- `npm run dev:v2`: compile/watch/restart v2 with development settings.
- `V2_INSPECT=1 npm run dev:v2`: attach a debugger on localhost:9229.
- `npm run typecheck` and `npm run build`: TypeScript checks and emitted runtime.
- `npm test`: architecture/unit/legacy checks; live v2 integration skips by default.
- `npm run test:v2`: opt-in PostgreSQL integration using a disposable schema;
  requires the configured database and permission to create/drop that schema.
- `npm run pg:validate`, `npm run pg:migrate:status`, `npm run pg:migrate:diff`:
  inspect schema validity/history/drift without resetting application records.

Existing checks cover entity routes, audit rollback, relationship errors, sanitized
responses, cookies/CSRF, revocation and local Swagger assets. Add behavior-focused
tests when implementing workflows, permissions or concurrency controls; successful
compilation and generated route coverage alone cannot establish those guarantees.
