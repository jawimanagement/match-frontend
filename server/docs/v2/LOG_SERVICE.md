# Log Service and peer synchronization (v2 proxy)

This guide covers the part of the v2 API that manages the separate Go **Log
Service**. Delivery, replication and snapshots run in that service, which lives
outside `webadmin` (`../log-services`). The v2 API only authorizes and forwards
management calls to it. As of 2026-11-28 the service's own design notes are in
`log-services/docs/` (`DATABASE_INTEGRATIONS.md`, `DELIVERY.md`,
`ARENA_SYNC_FORWARDING.md`, `ARENA_SYNC_CLOUD.md`, `ARENA_SYNC_SNAPSHOTS.md`).

## How the pieces connect

```
browser ──cookies+CSRF──▶ /v2/log/service/*  (Express, this repo)
                              │  level-1 check (application use case)
                              ▼
                         loopback HTTP + bearer token
                              ▼
                         Go Log Service  /v1/*  (127.0.0.1:3010 by default)
                              │
PostgreSQL logs ──trigger──▶ log_service_source_changes (outbox) ──▶ destinations / peers
```

- `src/application/v2/log-service.ts`: `LogServiceUseCases` and the
  `LogServicePort` it depends on. Every method requires `roles_info.level === 1`
  and returns `403 ADMIN_REQUIRED` otherwise.
- `src/application/v2/peer-configuration.ts`: `PeerConfigurationUseCases` with the
  same level-1 rule. It is exposed as `LogServiceUseCases.peers`.
- `src/infrastructure/v2/log-service.ts`: `createLogServiceClient(env)`. This is the
  only code that talks to the Go service.
- `src/shared/v2/log-service.ts`, `database-integrations.ts`, `peer-configuration.ts`:
  Zod request/response schemas. Responses from the Go service are parsed with them,
  so unexpected fields or shapes become `503 LOG_SERVICE_UNAVAILABLE`.
- `src/presentation/http/v2/router.ts` registers status, control, database and
  delivery routes. `presentation/http/v2/peer-configuration.ts` registers peer
  routes, and `peer-openapi.ts` documents them in Swagger.
- `src/main/v2.ts` wires `new LogServiceUseCases(createLogServiceClient(process.env))`.

## Configuration

Set these in the ignored backend environment file, never in the frontend:

| Variable | Default | Rule |
| --- | --- | --- |
| `LOG_SERVICE_URL` | `http://127.0.0.1:3010` | Must be `http:` on `localhost`, `127.0.0.1` or `[::1]`, with path `/` and no query, hash or credentials. Anything else is ignored. |
| `LOG_SERVICE_API_TOKEN` | none | Bearer token, at least 32 characters. Must match the Go service. |

If the URL is rejected or the token is missing or short, every route returns
`503 LOG_SERVICE_NOT_CONFIGURED`. The API still starts, and only this page fails.

## Client behaviour (`createLogServiceClient`)

- Sends `Authorization: Bearer <token>`. Writes also send `X-Actor-ID` with the
  verified operator's user ID. Browser cookies are never forwarded.
- `redirect: "error"`. Responses above 1 MiB are rejected.
- Timeouts: 25 s for `/v1/databases*` (connection tests and initialization),
  15 s for `/v1/peers*`, 6 s for everything else.
- Upstream errors with status 400, 404, 409, 429 or 503 and a safe
  `{ error, message }` body are passed through with the same status and code.
  Every other failure, including timeouts and schema mismatches, becomes
  `503 LOG_SERVICE_UNAVAILABLE`.

## Routes

All routes require the access cookie and super-administrator level 1. Writes
also require the `X-CSRF-Token` header and a JSON body. Responses use the normal
`{ success, code, message, data }` envelope. `:id` values are 26-character ULIDs.

### Service status and control

| Method and path | Body | Go endpoint | Returns |
| --- | --- | --- | --- |
| `GET /v2/log/service` | — | `GET /v1/status` | `logServiceStatusSchema` |
| `PUT /v2/log/service/control` | `{ enabled: boolean }` | `PUT /v1/control` | updated status |

Status includes the saved control (enabled, updated_at/by), worker ID, version,
process `state` (`starting`, `installing`, `running`, `pausing`, `paused`,
`degraded`, `stopping`), heartbeat, `delivery_available` with an optional
message, default retry policy, configured databases, and aggregate delivery
counts. Optional sections are `peer_forwarding_counts`, `peer_forwarding`,
`cloud_subscriptions`, `cloud_pulls` and `snapshots` (each capped at 100 rows,
with no credentials or row data).

### Database integrations (destination databases)

| Method and path | Body | Go endpoint |
| --- | --- | --- |
| `GET /v2/log/service/databases/tables` | — | `GET /v1/databases/tables` |
| `GET /v2/log/service/databases/:id` | — | `GET /v1/databases/:id` |
| `POST /v2/log/service/databases/test` | `databaseIntegrationSettings` | `POST /v1/databases/test` |
| `POST /v2/log/service/databases` | settings + `test_id` | `POST /v1/databases` |
| `POST /v2/log/service/databases/:id/activate` | `{ revision_id }` | `POST /v1/databases/:id/activate` |
| `POST /v2/log/service/databases/:id/disable` | `{}` | `POST /v1/databases/:id/disable` |

Workflow:

1. Read the source table catalog (`tables`: name, schema, column count).
2. Test the exact settings. The result has `test_id`, `passed` and `expires_at`.
   Proofs expire after ten minutes, and any edit needs a new test.
3. Save with the `test_id`. Each save creates an immutable revision
   (`revision_id`, `revision_number`). To keep a saved password, send
   `use_stored_password: true` and omit `password`. Reads never return the
   password, only `password_set`.
4. Activate a specific `revision_id`. This schedules the initial copy and then
   enables delivery. A long initialization can briefly pause source writes; the
   API returns a retryable 503 instead of waiting without limit.
5. Disable stops new routing but keeps the obligations already captured.

Settings fields: `name`, `host`, `port`, `database_name`, `username`, `password`,
`tls_mode` (`disable` or `verify-full`), `connect_timeout_secs` (1–10), `tables`
(1–50 lowercase identifiers), `max_attempts` (1–20), `initial_delay_secs`,
`max_delay_secs`, plus `id` and `base_revision_id` when editing.

### Deliveries

| Method and path | Body | Go endpoint |
| --- | --- | --- |
| `GET /v2/log/service/deliveries` | — | `GET /v1/deliveries` |
| `POST /v2/log/service/deliveries/:id/retry` | `{}` | `POST /v1/deliveries/:id/retry` |

Delivery rows contain state, attempts, cycle, next attempt and safe error
code/message, never captured row values. Retry starts a new whole-transaction
retry cycle. Use it after repairing the destination.

### Peers (node-to-node synchronization)

Peer responses send `Cache-Control: no-store`. If the adapter lacks peer support,
routes return `503 PEERS_NOT_CONFIGURED`.

| Method and path | Body | Go endpoint |
| --- | --- | --- |
| `GET /v2/log/service/peers` | — | `GET /v1/peers` |
| `PUT /v2/log/service/peers/node` | `{ name, capabilities, base_revision_id }` | `PUT /v1/peers/node` |
| `POST /v2/log/service/peers` | `peerSettings` | `POST /v1/peers` |
| `POST /v2/log/service/peers/:id/test` | `{ revision_id }` | `POST /v1/peers/:id/test` |
| `POST /v2/log/service/peers/:id/credential` | `{ confirmed: true }` | `POST /v1/peers/:id/credential` |
| `POST /v2/log/service/peers/:id/pause` | `{ confirmed: true }` | `POST /v1/peers/:id/pause` |
| `POST /v2/log/service/peers/forwarding/:id/retry` | `{ confirmed: true }` | `POST /v1/peers/forwarding/:id/retry` |
| `GET /v2/log/service/peers/applications` | — | `GET /v1/peers/applications` |
| `GET /v2/log/service/peers/applications/:origin/:group/attempts` | — | `GET /v1/peers/applications/:origin/:group/attempts` |
| `POST /v2/log/service/peers/applications/:origin/:group/retry` | `{ confirmed: true }` | `POST /v1/peers/applications/:origin/:group/retry` |

- `capabilities` is a unique, non-empty subset of `arena`, `centralized` and `cloud`.
- `peerSettings`: `id`, `name`, `capabilities`, `endpoint` (URL), `event_ids`
  (1–128), `origin_node_ids` (1–256), `token` or `use_stored_token`, and
  `base_revision_id` (`""` for a new peer). Saving creates an inactive revision.
- `GET` returns the configured node ID, local node, peers (with token presence
  flags but no tokens), runtime role flags and `activation_ready` with
  `activation_concerns`.
- `test` verifies the recipient identity of one saved revision.
- `credential` issues an incoming token once. The service stores only its hash,
  so the UI must show it a single time.
- `pause` stops traffic and keeps accepted work. `forwarding/:id/retry` retries the
  same failed forwarding obligation without changing its destination.
- Peer activation is not exposed yet. The UI shows it as "event setup pending".
- Incoming queue reads return 50 unresolved originals, oldest acceptance first.
  Continue using both `after_origin_node_id` and `after_group_id` from `next`.
- Incoming history returns 25 attempts, newest first. Continue with the exclusive
  `before_claim` cursor from `next_before`; lifetime claim numbers survive retries.
- Incoming retry requires `conflict`/`needs_attention`, no worker claim and the
  running application role. It resets only the attempt budget, audits the actor,
  and repeats all source receipt, ownership and predecessor checks. It cannot force
  a conflict through or replay applied work. Global processing pause is respected.

Recovery scenarios and maintenance rules:
[checkpoint 9.2](../../../../log-services/docs/ARENA_SYNC_RECOVERY_MANAGEMENT.md).

## Database side: capture and write ordering

Migration `20261122000000_log_delivery` connects scoring writes to the service:

- `logs.processed` plus index `logs_processing_order_idx`.
- Table `log_service_source_changes`: an outbox with a sequence, source
  transaction, operation, reference, row data and a frozen dependency graph.
- Trigger `log_service_capture` (after insert on `logs`): for successful audit rows
  on the synchronized tables (`athletes`, `category`, `age_group`, `weight_class`,
  `weight`, `events`, `contingent`, `participant`, `participant_team`, `draw`,
  `match_schedule`, `match_schedule_calls`, `weight_verification`,
  `weight_verification_calls`, `scores`, `final_score`, `winner`), it records the
  row and its parent rows. `users.password` is blanked in the graph.
- Trigger `log_service_audit_order` (before insert on `logs`) takes
  `pg_advisory_xact_lock(684261935)`.

In the API, `src/infrastructure/v2/transaction.ts` exposes `scoringTransaction`.
It takes the same advisory lock first (5 s lock timeout, then
`503 SCORING_WRITE_BUSY`) and sets `log_service.peer_intent`. The repository,
auth writes, draw saving and every match workflow use it. **All audited v2 writes
are therefore serialized in PostgreSQL**, so the outbox sequence matches commit
order. Keep any new audited write inside `scoringTransaction`; a plain
`db.transaction` would bypass that ordering.

## Changing this integration

- Add the Zod schema in `shared/v2/*` first, then the port method, the use-case
  method (with `authorize`), the client call and the route. Document new peer
  routes in `peer-openapi.ts` and others in `openapi.ts`.
- Keep credentials write-only: they must never appear in responses, audit
  snapshots, query strings or frontend storage.
- Tests: `tests/v2.log-service.test.ts`, `tests/v2.peer-configuration.test.ts`,
  `tests/v2.peer-progression.test.ts`.
