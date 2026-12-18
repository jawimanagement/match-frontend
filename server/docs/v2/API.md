# Scoring API v2

V2 uses the canonical PostgreSQL entities from `@musthida/scoring-entities@1.0.17`.
The legacy `/api` router, MySQL repositories, response formats and frontend client
remain available. V2 does not proxy requests to the legacy API or migrate its data.

## Start and test locally

From `webadmin/server`:

1. `npm ci` (requires registry access only when dependencies are not cached).
2. Configure PostgreSQL `DB_*` values in `.env`.
3. `npm run v2:init` generates stable secrets in ignored `.env.v2.local` with
   mode 0600. Existing files are retained. No secrets are printed.
4. `npm run pg:migrate` applies committed canonical schema/index migrations.
5. `npm run v2:bootstrap` creates the first level-1 user and prints its generated
   credentials once. It refuses to reset an existing username. Optional environment
   inputs are `V2_BOOTSTRAP_USERNAME` and `V2_BOOTSTRAP_PASSWORD` (12–72 bytes).
6. `npm run build && npm run start:v2` starts only v2. `npm start` starts the
   existing combined server with both `/api` and `/v2`.

Open `http://localhost:<PORT>/v2/docs/` (development PORT is 3001). The full
OpenAPI 3.1 document is at `/v2/openapi.json`. Swagger's JS/CSS are served from
installed dependencies; validation against swagger.io is disabled. There is no
CDN or internet requirement to open documentation or use the API.

For development, run `npm run dev:v2`. It forces `NODE_ENV=development`,
watches TypeScript, recompiles with source maps and restarts only `dist/v2.js`.
SQL logs appear in the same terminal. Ctrl+C stops both watchers. For breakpoints,
run `V2_INSPECT=1 npm run dev:v2` and attach a Node debugger to localhost:9229.
Stop another server using the configured API port before starting this command.
The v2 server logs each completed HTTP request with its method, accessed
path, response status and duration. Statuses are colored in supported terminals
(`NO_COLOR` disables colors). Query strings, bodies and cookies are not logged
by this HTTP logger.

In Swagger, execute `/auth/login` first. The browser stores HttpOnly access and
refresh cookies. The bundled interceptor copies the readable `v2_csrf` cookie
into `X-CSRF-Token` for writes. The Authorize dialog cannot manually set HttpOnly
cookies. Use `/auth/me` to inspect your sanitized claims, and `/auth/refresh` to
rotate the refresh token. Logout works with a valid refresh cookie even if the
access cookie expired. To change the initial password, PUT `/users` with the
current user's id, username, name, roles_id, and a new password; it revokes that
user's sessions, including the current one. Log in again afterward.

## Draw and schedule workflows

In Swagger, log in under **Authentication**, then open **Draw and scheduling**.
Both write operations include a request example. Swagger sends the CSRF header from
the login cookie when you execute a write.

- `GET /v2/draw/list` returns grouped rows and a total. Groups are scoped by
  event, weight, pool, and draw type. `athletes_count` counts unique athlete
  members, and `category` combines the category, weight gender, age group, and
  optional class. The label omits gender when the weight has none. Weightless
  placements are available from `GET /v2/draw`.
- `GET /v2/draw/weight/list/:id` returns paginated draw placements. The path ID
  is `weight_id`. Use the standard `filters` query to narrow by `events_id`,
  `pool`, or `draw_type`.
- `GET /v2/draw/group/:id` returns one saved bracket (`drawBracketResponseSchema`)
  for a draw group ID from `/draw/list`. Each bracket entry includes its
  `bracket_number` and, once assigned, `schedule_number`.
- `GET /v2/draw/participant-team/list` returns draw candidates: participant teams
  with their members, contingent, eligibility (`valid`) and whether they are
  already placed (`drawed`). A team is valid when it has members, all members are
  valid, and the member count is within the category's `min_athlete` to
  `max_athlete`. Filterable columns are `event_id`, `weight_id`, `gender`,
  `contingent_id`, `category_id`, `age_group_id`, `weight_class_id`, `valid`, and
  `drawed`. Search covers `name` (member names) and `contingent`.
  Draw group lists filter on `events_id`, `weight_id`, `pool`, `draw_type`,
  `gender`, the weight division IDs, and `match_status`, and can sort by `pool`,
  `team_count` and `athletes_count`.

- `POST /v2/draw/group/:id` saves a knockout bracket for the weight ID in the
  path and `event_id` in the body. See [the payload example](../../TODOS.md#proposed-payload).
  The server defaults `draw_type` to `match`, validates the feeder graph, and
  advances teams with a genuine bye directly into the next match. Only playable
  matches get schedule rows. Bracket numbers start at 1 and follow round order. Each bracket needs a team or
  feeder. A bracket with just one unresolved feeder can route that feeder directly
  to the next match. Repeated placements return `409 ALREADY_DRAWN`.
  A successful response contains the pool, match IDs by bracket number, and
  automatic bye advancements. Each advancement records the original bye bracket
  number and the renumbered destination. Moved placements preserve their draw number and
  record the advancement in the draw audit. New matches have empty scheduling fields.
- `POST /v2/draw/batch/:id` accepts `event_id` and an array of bracket results
  in `brackets`. The path ID is the weight. The whole batch commits together
  and returns the saved groups in consecutive pool order.
- `PUT /v2/match/schedule/:id/assignment` assigns the schedule for one pending
  match. The body contains `date` (YYYY-MM-DD), `session`, `arena`, and
  `schedule_number`. Schedule numbers are unique within an event, weight, pool, and schedule type.

The draw and scheduling routes require cookie authentication and CSRF. The draw and scheduling
writes commit with their audits. Generated match and draw rows reject generic
updates and deletes so bracket links and placements stay consistent.

## Bulk schedule generation

Both routes are listed in Swagger under **Draw and scheduling**. The path ID is
the event. Filter the draw list by `events_id` and send its group IDs in the
intended order, up to 100. `columns[].sortDir` supports `pool` and `team_count`.
The event must have a positive arena count, and all selected playable matches
must be pending.

- `POST /v2/match/schedule/generate/:id/preview` returns the assignments,
  rest-gap warnings, and a fingerprint. The preview is read-only.
- `PUT /v2/match/schedule/generate/:id` accepts
  `{ request, fingerprint }` from the preview. The server recomputes the plan
  under the event lock and rejects stale previews with `409 SCHEDULE_CHANGED`.
  The match updates and their success audit rows commit together. Failed writes
  use the normal audit failure path.

For example, a preview for arenas 1 through 3 can use:

```json
{
  "group_ids": ["01ARZ3NDEKTSV4RRFFQ69G5FAV"],
  "mode": "range",
  "first_arena": 1,
  "last_arena": 3,
  "numbering": "continue",
  "seed": 123
}
```

Manual mode accepts `arenas` and an `assignments` array with one
`{ group_id, arena }` per group. **Range** distributes pools longest-first,
keeps each pool on one arena, and reserves one numbering lane per arena
(1, 4, 7 on arena 1 when three arenas are used).

**Randomized** uses the event's arena count and the supplied seed. It numbers
all bouts at the same distance from the final before advancing to the next
round. This also distinguishes early rounds that share the `preliminary`
label. Within each round, the planner prioritizes ready bouts from larger pools.
It aims for two full rotation slots between a feeder and the next bout.
One rotation slot represents up to one bout per arena running in parallel.
If every remaining bout in the round needs more rest, the preview marks the
next bout **Rest break required**. Arena rotation and consecutive numbering
continue across round boundaries.

All modes preserve feeder order. Manual mode aims for two to four
intervening bouts on that arena. The preview warns about short gaps in every
mode and gaps above four in manual mode. The operator can confirm after
reviewing the warnings. The projected gap is a planning estimate. Use the
actual feeder finish times before calling the athletes.

Continue includes the previous numbers of the selected matches when finding the
event maximum. Restart uses 1 and rejects any proposed number already assigned
to a match in the same event, weight, pool, and schedule type outside the selection. Generation writes `arena` and
`schedule_number` with their audit metadata. Dates and sessions are assigned
separately. Draw list counts come from playable matches. Bracket detail returns
`schedule_number` beside the original `bracket_number`.

## Bulk schedule editing

`PUT /v2/match/schedule/bulk/:id` takes the event ID and
`{ "matches": [{ "id": "...", "arena": 2, "schedule_number": 12 }] }`.
Edit up to 500 pending matches in one request. Every arena must be configured
for the event. The backend checks scheduled feeders against their next bouts,
including related matches outside the batch.

The database enforces unique schedule numbers per event, weight, pool, and
schedule type. Swaps are atomic, and all assignments and audit rows roll back
if any edit fails. The endpoint updates arena and schedule number together.
Date and session are assigned separately.

## Resource routing

The resource registry in `src/shared/v2/resources.ts` defines all 21 entities:
athletes, events, age groups, categories, weight classes, contingents,
participants, participant teams, weights, match schedules, match calls, scores,
final scores, draws, weight verification, verification calls, winners, users,
roles, sessions, and logs. Swagger documents their exact schemas and paths.

Match routes follow the requested pattern:

- POST `/v2/match/schedule`: create.
- PUT `/v2/match/schedule`: update; id is in the body.
- DELETE `/v2/match/delete/:id`: delete.
- GET `/v2/match/schedule/:id`: detail.
- GET `/v2/match/schedule`: bounded collection.
- GET `/v2/match/list`: datatable response.

Match list, collection, and detail responses include `red_corner_info`,
`blue_corner_info`, and `winner_info` from `listMatchScheduleSchema`. Each
contains the team ID, contingent name, and participant IDs and names, or
`null` when the corner or winner is unassigned. The existing hydrated
`weight` remains available.

Other resources follow the same create/update/detail/list pattern, with their
full route in Swagger (for example `/participant/team`, `/weight/verification`).
Logs are read-only and written only by the audit mechanism. Sessions are created
and refreshed by authentication, not generic CRUD; their DELETE endpoint revokes
the session. Non-admin users can see/revoke only their own sessions and read only
their own user record. Logs and user/role management require level 1. A full
business permission matrix is intentionally deferred.

`/v2/public/*` is reserved and returns 404. Public events/users endpoints will be
defined later. No public/client token or anonymous business reads are enabled.
Authentication and health endpoints are necessarily accessible before login.

## Inputs, output and queries

Create IDs are server-generated 26-character ULIDs. Audit fields, verification
identity/time and increment counters are server-owned. Unknown
body properties are rejected. PUT requires the editable entity fields plus id;
nullable fields can be omitted and default to null. User password is optional on
PUT, and is hashed if supplied. Passwords never appear in read DTOs or JWT claims.

Weight writes accept `category_id`, `age_group_id`, nullable `weight_class_id`,
and nullable `gender` (1 for Male, 2 for Female). Related records must already
exist. Reads hydrate the package's
`category_info`, `age_group_info`, and `weight_class_info`. Participant/team reads
include canonical related data; match reads include `weight` for code-based UI
selection. Draw placements store the event and weight IDs directly. Generic draw
writes infer omitted scope from the team and validate supplied scope. Related
data is fetched in batches, avoiding one query per row.

Success responses are `{ success: true, code, message, data }`, with 201 for
creation and 200 for reads/updates/deletes. Errors include status, a stable error
key, message and request_id. Referenced deletes/duplicate keys return 409.

Both collection and datatable endpoints accept a JSON-encoded
`DataTableRequest` in the `datatable` query parameter. Its `columns` array
sets sort precedence and selects searchable columns when `search.column` is
empty. If no columns are marked searchable, the resource's searchable columns
are used. The `filter` array applies to both the rows and the total.

Existing clients can continue using the flat query parameters.

- `limit` defaults to 25, maximum 100; `offset` defaults to 0, maximum 1,000,000.
- `sort` and `sortDir=asc|desc` select an allowlisted sort column and direction.
- `search` and `searchColumn` apply text search with a 200-character limit.
- `filters`: a JSON array of `{ column, operator, value }`, at most 20 filters.
  Operators are `=`, `!=`, `>`, `<`, `>=`, `<=`, `in`, and `not in`; array filters
  have at most 100 values. Password/token/JSON columns are not queryable.

Datatable data is `{ items, total }`. Participant tables support name,
national_id, gender, contingent and category search/sort/filter through safe
joins. Other table filters use their physical scalar column names. Read DTOs
may include hydrated relations beyond the base model.

Participant and match schedule lists accept `category_id`, `age_group_id` and
`weight_class_id` through the related weight. Participants can filter by
`events_id`, `contingent_id`, `weight_id` and `verification_status`.
`verification_status` uses the latest verification record for the team's current
weight or `unverified` when absent. Draw lists support the same weight division
fields and `match_status`. Group status is `running` if any match is running,
`finished` if all matches are finished, `pending` otherwise, or `unassigned`
if the group has no matches. Placement filters use their linked match status.

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the implementation map, dependency
rules, feature-extension workflow and current design concerns.

- Domain: sanitized user/principal, session state, errors, query contracts.
- Application: independent create/update/delete/detail/all/list use cases, each
  receiving a narrow `Pick` of package repository methods; query ports supplement
  package repositories that do not expose list methods. Auth use cases have
  independent injected ports and no Express/Knex dependency.
- Infrastructure: PostgreSQL adapters, transactional audit, credential hashing,
  signed tokens, and in-process session status. Related reads are batched.
- Presentation: schema validation, HTTP/auth/CSRF guards, current-user helper,
  routing and generated Swagger. The composition root wires the implementations.

See [AUTHENTICATION.md](AUTHENTICATION.md) for revocation,
[OPERATIONS.md](OPERATIONS.md) for memory/offline/audit behavior and
[LOG_SERVICE.md](LOG_SERVICE.md) for `/v2/log/service/*`. Unsupported legacy
workflows remain in `webadmin/TODOS.md`. Knockout bracket saving, scheduling,
calls, start and finish are ported. Spreadsheet imports, pool competitions,
redraws, medal/MVP aggregation and realtime scoring are not.

## Bulk date and session assignment

`PUT /v2/match/schedule/bulk/:id/date-session` takes the event ID and a body
with `ids` (1–500 match IDs), `date` (YYYY-MM-DD), and `session`
(`morning`, `afternoon`, or `evening`). The endpoint returns
`{ "updated": 2 }` for a two-match update. All matches must be pending and
belong to the selected event. The update and audit records commit together.
This workflow updates date and session independently of arena and schedule number.

## Match calls and arena start

Match schedule responses include a top-level `calls` array ordered by
`count`. Each item has `count` and `created_at` (Unix milliseconds).
When the same call is stored for both corners, the response returns it once
with its earliest recorded timestamp. `POST /v2/match/calls` takes
`match_schedule_id` and an optional expected `call_count`. One request
records the next call for every assigned corner in a single transaction.
For older clients, an optional `participant_team_id` selects the returned
call record and must match an assigned corner.

The highest stored call number determines the next call. Existing uneven
histories are preserved. The server rejects a stale request or a fourth call.
Calls are optional before starting.

`PUT /v2/match/start` takes `{ "events_id": "...", "arena": 1, "id": "..." }`.
A match assigned to that event and arena can start from any status. The
transaction finishes the other running matches in that scope and starts
the selected match. A repeat start on the active match leaves its status
and audit metadata intact. The response includes the affected
`finished_ids`. Officials choose winners through a separate workflow.

## Log Service and peers

Super administrators manage the separate Go Log Service through
`/v2/log/service/*`: status and pause/enable, destination database integrations,
delivery retries, and peer node configuration. Swagger lists them under
**Log Service**. See [LOG_SERVICE.md](LOG_SERVICE.md) for each route, body and the
change-capture design.

## Write ordering

Every audited write, including generic CRUD, waits for one PostgreSQL advisory
lock, so writes are processed one at a time. If the lock is not available within
5 seconds, the API returns `503 SCORING_WRITE_BUSY`; clients may retry. See
[ARCHITECTURE.md](ARCHITECTURE.md#concurrency-and-read-consistency).

## Finish a match

`PUT /v2/match/schedule/finish` accepts the shared `finishMatchRequestSchema`.

```json
{
  "match_schedule_id": "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  "winner": null,
  "remarks": null
}
```

For a winning team, `winner` is its current corner's participant team ID and
`remarks` is one of `score`, `wmp`, `technique`, `disqualification`, or
`surrend`. Both fields are required. Team wins require a reason. The winning
corner receives `winner_status.status = "winner"` and the reason. Its opponent
receives `"loser"` and empty remarks.

For `winner = "draw"`, both corners receive `"draw"`. For `winner = null`,
both receive `"pending"`. Both outcomes store `match_schedule.winner = null`
and empty remarks on both corners. Scores and corner athlete statuses are
preserved.

The match status becomes `finished`. Its winner replaces the corner named by
`next_corner` on `next_match_schedule_id`. Draw or no winner clears that
destination corner. Corrections apply even when the destination is running or
finished. The operator reviews a confirmation before submitting. The destination's
stored result is edited separately when a correction also changes that result.

The event lock serializes match workflows. The result, direct advancement and
their audit rows commit together. Invalid corner winners and broken bracket
references are rejected. Responses include `id`, `status`, `winner`,
`next_match_schedule_id`, and `next_corner`.
