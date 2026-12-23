# Webadmin v2 implementation

Open `/admin/v2` in the webadmin app, or choose **Open v2 admin** on the
legacy admin login page. The workspace uses the PostgreSQL v2 account and its
cookie session. Start the backend with `npm run dev:v2` from `webadmin/server`
and the frontend with `npm run dev` from `webadmin`.

The v2 client defaults to port 3001 on the same hostname as the UI. Set
`VITE_ADMIN_V2_API_URL` for another port or proxy path. Keep the UI and API
hostnames the same so the UI can read the v2 CSRF cookie. Add the frontend's
exact origin to the backend's `V2_CORS_ORIGINS` when using another LAN address
or port. The readable CSRF cookie uses path `/`; the HttpOnly access and refresh
cookies keep their API paths.

Sidebar navigation stores the selected section in the URL. Refreshing a link
such as `/admin/v2?section=participant` returns to Participants.

## Frontend architecture

Backend references: `server/docs/v2/README.md` lists the API docs, and Swagger
at `/v2/docs/` is the live contract.

### Layers and the import rule

`tests/architecture.test.ts` enforces these imports (`src/app` and `main.tsx`
are exempt because they are the composition root):

| Layer | May import | v2 location |
| --- | --- | --- |
| `domain` | `domain` | (none yet) |
| `application` | `application`, `domain`, `shared`, and the external package `@musthida/scoring-entities` only | `src/application/v2/` |
| `infrastructure` | `infrastructure`, `application`, `domain`, `shared` | `src/infrastructure/api/v2/` |
| `presentation` | `presentation`, `application`, `domain`, `shared` | `src/presentation/v2/` |
| `shared` | `shared`, `domain` | `src/shared/` |

The consequence: presentation never imports Axios adapters. It receives the
`V2Api` object through React context.

### Request path, end to end

```
App.tsx  route /admin/v2
  └─ app/V2WorkspaceRoute.tsx      composition root: QueryClient + createV2Api(...)
       └─ presentation/v2/queries.tsx   V2ApiProvider, useV2Api, useV2Write, useV2OpenApi
            └─ Workspace.tsx           auth gate, sidebar, ?section= routing
                 ├─ Records.tsx         generic datatable for any ResourceKey
                 ├─ Draws.tsx           draw candidates + saved groups + brackets
                 └─ LogServiceSettings  Log Service + PeerSynchronization
                      │ calls V2Api methods (application/v2/contracts.ts)
                      ▼
infrastructure/api/v2/index.ts  createV2Api → resourceApi / drawApi / matchScheduleApi / logServiceApi
  └─ client.ts                   Axios: credentials, CSRF header, single-flight refresh, V2ApiError
```

### File map

`src/app/`
- `App.tsx`: registers `/admin/v2`. `V2WorkspaceRoute.tsx` builds the
  `QueryClient` (30 s stale time, 5 min GC, one retry only for network/5xx errors,
  no mutation retry) and the API, and wires `onSessionLost` (clear private
  queries) and `onRefresh` (mark `auth`, `sessions`, `logs` stale).

`src/application/v2/` (contracts and pure logic, no React or Axios)
- `contracts.ts`: `resourceKeys` (the 21 entities), `ResourceKey`, `QueryPrefix`,
  `Row`, `Page`, `Write<I, O>` (`execute` plus `invalidates`), `ResourceApi`,
  `V2Api` (the whole port the UI uses), `V2ApiError`, and draw/schedule types
  re-exported from the package.
- `cache.ts`: `writeAction(prefix, execute, affected?)` and the `related` table of
  extra prefixes each entity's writes invalidate. Every write also invalidates `logs`.
- `workspace.ts`: `WorkspaceSection` = `ResourceKey | "log_service"`.
- `draw-bracket.ts`, `split-draw.ts`: bracket shuffling with byes, team-limit
  splitting, contingent spreading and clash detection.
- `table-export.ts`: export value conversion. `log-service.ts`,
  `peer-configuration.ts`: Log Service read/write contracts.

`src/infrastructure/api/v2/`
- `client.ts`: `createV2Client`, `requestData` (sends `?datatable=<json>` and
  unwraps `{ success, data }`), `v2BaseURL` (same host, port 3001, unless
  `VITE_ADMIN_V2_API_URL` is set) and `readCsrfCookie`.
- `index.ts`: `createV2Api` maps each `ResourceKey` to its backend path.
- `resource.ts`: `resourceApi(client, prefix, { path, listPath?, deletePath?, access? })`
  gives `all`, `list`, `detail`, plus `create`/`update` (omitted when `access` is
  set) and `remove` (omitted when `access: "read"`).
- `category.ts`, `draw.ts`, `match-schedule.ts`, `log-service.ts`,
  `peer-configuration.ts`: adapters for dedicated endpoints.

`src/presentation/v2/`
- Shell: `Workspace.tsx` coordinates theme, navigation and session state.
  `WorkspaceHeader.tsx` renders status and account controls, `useWorkspaceSession.ts`
  owns session queries and sign-out, and `SignIn.tsx` owns the sign-in form.
  `WorkspaceSection.tsx` renders the screen selected through `Sidebar.tsx`.
- Data hooks: `queries.tsx`, `query-cache.ts` (`invalidateV2`,
  `clearPrivateV2Queries`, `currentUserKey`).
- Generic records: `resources.ts` (`views`: label and columns per resource),
  `Records.tsx`, `RecordRowActions.tsx`, `RecordValue.tsx`,
  `RecordForm.tsx` (fields from the OpenAPI write schema),
  `RecordDetails.tsx`, `ReferenceSelect.tsx`, `form-fields.ts`, `RowActions.tsx`,
  `filters.ts` (`recordFilters` per resource) and `FilterDrawer.tsx`.
- Export: `TableExport.tsx`, `export-files.ts`.
- Draw: `Draws.tsx` resolves draw URLs and selects the screen. `DrawGroups.tsx`
  lists saved groups, and `DrawPlacements.tsx` manages placement records.
  See also `DrawCandidates.tsx`, `DrawBracketForm.tsx`,
  `DrawBracketView.tsx`, `draw-bracket-layout.ts`, `draw-bracket-pdf.ts`,
  `draw-display.ts`.
- Match schedule: `AssignmentForm.tsx`, `BulkDateSessionForm.tsx`,
  `GenerateScheduleForm.tsx`, `useBulkScheduleEditor.tsx`, `MatchCalls.tsx`,
  `FinishMatchForm.tsx`, `MatchScheduleRowDetails.tsx`, `DateField.tsx`.
- Log Service: `LogServiceSettings.tsx`, `DatabaseIntegrations.tsx`,
  `DatabaseIntegrationForm.tsx`, `IntegrationActivation.tsx`,
  `DeliveryProgressTable.tsx`, `PeerSynchronization.tsx`, `PeerConnectionForm.tsx`,
  `LocalNodeForm.tsx`, `PeerSynchronizationProgress.tsx`, `PeerAuthorityRegistry.tsx`
  (Ownership tab: owners, fingerprint, adoption, peer mode), `PeerActivationDialog.tsx`,
  `ArenaExecutionDialog.tsx` (fenced arena transfer).
- Live refresh: `useScoringChanges.ts` (incoming-change notices → coalesced invalidation),
  adapter `infrastructure/api/v2/changes.ts`, mapping `prefixesForKinds` in `application/v2/cache.ts`.

### How to add things

**A new backend entity shown as a plain table**
1. Add the key to `resourceKeys` in `application/v2/contracts.ts`.
2. Map it in `createV2Api` (`infrastructure/api/v2/index.ts`) with
   `resourceApi(client, "<key>", { path: "/<backend path>" })`. Use
   `access: "read"` or `"revoke"` when the backend has no generic writes.
3. Add its `views` entry in `presentation/v2/resources.ts`. Mark searchable
   columns and give any default sort with `sortDir`.
4. Add it to a `Sidebar.tsx` section and, if writes change other screens, list
   those prefixes in `cache.ts` `related`.
5. Optional: add `recordFilters` in `filters.ts`, or set `views[key].scope`
   for a plain event filter.

`Records` then provides list, search, filters, export, details, create, edit
and delete. Forms come from the server's OpenAPI write schema, so no form code
is needed for plain CRUD.

**A new dedicated workflow (a backend action outside generic CRUD)**
1. Add the input/output types and a method on `V2Api` in `contracts.ts`
   (prefer package types from `@musthida/scoring-entities`).
2. Implement it in an adapter with `writeAction("<main prefix>", execute,
   ["<other prefixes>"])`.
3. In the component, `const action = useV2Write(api.myAction, afterSuccess)`.
   It awaits invalidation of the listed prefixes on success, and a failed write
   leaves the cache untouched.
4. Add the row command in `Records.tsx` (see the `match_schedule` actions) or in
   the dedicated screen. Confirm destructive or irreversible actions.

**A new configuration page** (like Log Service)
Add the name to `WorkspaceSection` in `application/v2/workspace.ts`, render it in
`WorkspaceSection.tsx` next to `log_service`, and add it to the Configuration section.

### Conventions
- Query keys start with the resource prefix: `[prefix, "list" | "detail" | "options", params]`.
- Pass the query `signal` through to adapters so navigation cancels requests.
- Never store credentials (database passwords, peer tokens) in query data,
  mutation variables or browser storage.
- Show server errors from `V2ApiError.message`. `request_id` helps match backend logs.

### Commands
- `npm run dev`: Vite. Start the API with `npm run dev:v2` in `server/`.
- `npm run typecheck`, `npm run lint`, `npm run build`.
- `npm test`: `tests/*.test.ts` (Node test runner), including
  `architecture.test.ts`, `v2-client.test.ts`, `v2-draw.test.ts`,
  `v2-split-draw.test.ts` and `v2-export.test.ts`.


## Implemented

- [x] Separate Axios client and base URL under `src/infrastructure/api/v2/`.
  Existing scoring and admin clients keep their own transport and login.
- [x] V2 login, current user, health, logout, and single-flight cookie refresh
  within the workspace. Session changes discard cached private data.
- [x] TanStack Query for datatable pages, record details, relation pickers, and
  OpenAPI write schemas. Queries pass cancellation signals to Axios. The v2
  workspace and its query library load at the v2 route.
- [x] Event, category, age group, weight class, weight, athlete, contingent,
  participant team, and participant browse, create, edit, and delete.
- [x] Match schedules, match calls, weight verification and calls, scores,
  final scores, and winner records. Pending matches have a dedicated schedule
  assignment form for date, session, arena, and schedule number.
- [x] Draw candidates and saved knockout groups appear together. Candidate
  search covers member names and contingents. Filters include event, weight,
  category, age group, weight class, gender, contingent, eligibility, and draw
  status. Select at least two valid, undrawn teams from one event and weight.
- [x] The knockout modal shuffles teams into a balanced bracket with byes.
  Stop freezes the preview. Confirm saves it, refreshes the active draw tables,
  and opens the saved bracket at `/admin/v2?section=draw&id=<group-id>`.
  The confirmation result includes a link if the browser blocks the new tab.
- [x] The optional team limit creates static split previews. It balances the
  last two brackets, spreads contingents, and flags direct clashes that remain
  after byes. The batch saves atomically in consecutive pools for its event and
  weight.
- [x] Saved groups show the category, pool, draw timestamp, and team count.
  The preview and saved bracket offer one-sided and mirrored two-sided layouts
  with numbered feeder lines and highlighted winners. Solo entries stack the
  athlete and contingent. Team entries show the contingent. Placement records
  and standalone placement CRUD remain accessible from the draw workspace.
- [x] Saved brackets download as a single-page PDF in the selected layout.
  The export uses A4 when it fits and increases the page size for larger brackets.
- [x] Users, roles, session revocation, and read-only audit logs. User and role
  writes and audit access follow the v2 super-admin level check.
- [x] Responsive console with an icon sidebar on desktop, a compact tablet rail,
  and a phone navigation drawer. The placeholder logo lives in `Sidebar.tsx`.
  Light and dark modes persist independently of the legacy UI.
- [x] Row commands use a three-dot menu. Delete and revoke require confirmation.
- [x] Participant, draw, and match schedule drawers support combined server
  filters and reset. Participant status means the latest recorded weight
  verification. Draw groups use the state of matches in their event, weight,
  pool, and type. Placement status refers to the linked match.
- [x] Every v2 datatable can export the current page or all filtered rows to
  Excel, CSV, and PDF. Full exports page the API in batches of 100 and stop
  with a clear message above 5,000 rows.
- [x] Read and write DTOs follow the published `@musthida/scoring-entities@1.0.18`
  contract (pinned in both `package.json` files) and the server OpenAPI document. Generic edit forms use the server's
  writable fields so hydrated relations and audit fields stay out of payloads.

## Cache policy

The app route assembles the HTTP adapters and a dedicated `QueryClient`.
Application contracts describe reads and writes. Presentation hooks translate
them into TanStack queries and mutations. The UI does not import Axios adapters.

Use a resource key first in every read key. Category keys include
`["category", "list", params]`, `["category", "detail", id]`, and
`["category", "options", params]`. Declare the same prefix in the write adapter
with `writeAction("category", execute)`, as in
`src/infrastructure/api/v2/category.ts`. `useV2Write` awaits prefix
invalidation on success. Active queries refetch and inactive queries become
stale. Failed writes leave the read cache alone. The record editor stays open
after a successful save and resets to the server response. After creating a
record, the next save updates its assigned ID.
[TanStack Query mutation invalidation](https://tanstack.com/query/v5/docs/framework/react/guides/invalidations-from-mutations)

All writes invalidate audit logs. Category, age group, weight class, weight,
participant and team changes also invalidate affected hydrated lists and draw
counts. Saving a bracket invalidates both `draw` and `match_schedule`.
Schedule assignment and generation invalidate `match_schedule` and `draw`. Automatic refresh marks
`auth`, `sessions`, and `logs` stale without interrupting the retry it is serving.

## Generate schedules from Draws

- [x] In **Saved draw groups**, filter by event and optionally sort by **Pool**
  or **Team count**. Select up to 100 groups across pages and choose
  **Generate schedule**. The modal follows the table sort. An event without a
  configured arena count is blocked before the modal opens.
- [x] **Manual** rotates the selected arena numbers through the pools in order.
  Each pool has a radio override. **Arena range** uses an inclusive interval,
  and keeps each pool on one arena. **Randomized** assigns arenas per bout.
  It numbers all bouts in each round before advancing, from the earliest
  preliminary through the finals. Within each round, larger pools have priority among ready bouts. The preview
  flags where a rest break is needed. Arena rotation continues into the next
  round.
- [x] **Continue event numbering** starts after the largest assigned event
  number. **Restart at 1** checks for conflicts within the same event, weight,
  pool, and schedule type. Review the preview and any rest-gap warnings before
  confirming. Date and session are assigned separately.
- [x] **Scheduling** shows how many playable matches have an arena and schedule
  number. Both bracket layouts and the PDF use assigned schedule numbers where
  available and fall back to bracket numbers before assignment.

## Bulk edit match schedules

Filter **Match schedules** by event, select pending bouts across pages, then
choose **Edit**. Change arenas and schedule numbers inline or set one arena
for all selected rows. **Save** opens a confirmation. **Cancel** restores the
original values. Backend validation errors keep the draft open.

## Export values

Pass `format(value, row)` on an export column to override its conversion.
Otherwise `formatExportValue` uses the displayed relation name and timestamp,
maps gender codes, and preserves string IDs and
numeric cells. CSV quotes values and neutralizes formula-like text.

## Pending and remarks

- [ ] Define and implement pool competition workflows. The bracket editor
  saves knockout brackets with the existing `match` draw command.
- [ ] Add a dedicated redraw workflow. Generated bracket rows use the assignment
  and Finish commands and are protected from generic edits and deletion.
- [x] Advance the winner after a played match through Finish.
- [ ] Port spreadsheet imports, reports for medals and MVP, legacy timer
  settings, and realtime scoring, announcer and judge flows. The v2 record
  screens provide their canonical CRUD where available.
- [ ] Define event and arena permission policies before using the workspace as
  an event isolation boundary. The backend currently defines access rules.
- [ ] Coordinate cookie refresh across browser tabs if the deployment needs
  multiple v2 admin tabs per session. Refresh is serialized within a tab.
- [ ] Review the production V2 proxy and CORS settings on the deployment host.
  Install dependencies before offline use. Query caching lives in memory and
  does not queue writes for later synchronization.

## Bulk date and session assignment

In **Match schedules**, filter by event, select pending matches, then choose
**Assign**. Pick a date and session and confirm **Save assignment**. Expand
a row to see its date, session, and bracket information.

For other v2 record tables, pass Ant Design's `expandable` configuration to
`Records`. The generic `DataTable` accepts the same configuration through
`rowExpansion` and still supports its existing expandable child rows.

```tsx
<DataTable
  apiPath={apiPath}
  columns={columns}
  rowExpansion={{
    expandedRowRender: (row) => <span>{String(row.description ?? "")}</span>,
    rowExpandable: (row) => Boolean(row.description),
  }}
/>
```

## Calls and starting a match

In **Match schedules**, use **Calls** to confirm the next call for the match.
Each match has three numbered calls. Every assigned corner receives the same
call number. Use **Start match** in the row
menu and confirm the arena switch. A match with an assigned arena can be
started from any status. Starting it marks the other running matches on that
event and arena finished. Winner selection is separate.

## Finishing a match

- [x] **Match schedules → row actions → Finish** opens a result form for any match.
- [x] Select Blue, Red, Draw, or No Winner and a reason. An empty corner is disabled.
  The reason defaults to Score. Both fields must be selected before saving.
- [x] **Save result** opens a confirmation popover. Confirming finishes the match
  and updates the next match's designated corner. Corrections can replace that
  corner even after the next match starts.
- [x] Draw and No Winner clear the next corner and discard the selected reason.
  Scores remain available. Match and draw reads refresh after success.
- [ ] If a correction also changes a downstream result, the operator edits that
  result through Finish separately.

## Log Service configuration

Checkpoints 9.3–9.5 and Steps 10–11 (2026-11-29): **Ownership** tab with the authority registry
(shared catalog and event planning owners, fingerprint), record adoption and confirmed **Enable peer
mode**; the peer row menu has a real **Activate** action (fresh identity/registry check, optional cloud
generation); per event **Arenas** opens the fenced execution transfer. Peer drafts default to the shared
catalog scope. The workspace subscribes to `/v2/changes/stream` while signed in and invalidates the
affected prefixes (400 ms coalescing; full synchronized refresh after reconnects). See
`../log-services/docs/ARENA_SYNC_ACTIVATION.md`, `ARENA_SYNC_DELEGATION.md`, `ARENA_SYNC_NOTIFICATIONS.md`
and the operator guide `ARENA_SYNC_OPERATIONS.md`. Browser layout checks of these controls are pending.

Step 9 configuration checkpoint (2026-11-28): the Log Service page now includes a
Peer synchronization section with local labels/capabilities, disabled peer drafts,
complete-event/origin selection, saved-revision identity verification, confirmed
one-time incoming credentials, traffic pause and safe replication progress/retry.
Seven super-admin/CSRF-protected backend operations are documented in Swagger.
Ordinary writes invalidate `log_service`; credential-bearing inputs/outputs bypass
TanStack mutation caches and still invalidate the same prefix after success.
The page reports actual startup flags separately from metadata. Ownership provisioning,
snapshot recovery and confirmed distributed activation remain pending;
the UI and API expose this gate explicitly. See the
[management review](../log-services/docs/ARENA_SYNC_MANAGEMENT.md). Backend routes
for this page are listed in `server/docs/v2/LOG_SERVICE.md`.

Checkpoint 9.2 adds the unresolved incoming queue (50 per page), expandable processing
history (25 per page), confirmed failed-update retry and actual application-role gating.
Retries retain original identity/history and repeat source authority/predecessor checks.
History reads stop when collapsed; leaving the progress tab stops its polling. Writes
invalidate only `log_service`. Shared catalogs will use one designated planning owner
as confirmed by the user; provisioning remains a separate pending checkpoint.
See [incoming recovery](../log-services/docs/ARENA_SYNC_RECOVERY_MANAGEMENT.md).

Checkpoint 9.2 is complete and verified (2026-11-28). Final checks fixed a shared
request-helper bug that discarded explicit queue/history query parameters; datatable
encoding is preserved. Browser verification now exercises the actual Axios adapter
and HTTP cursors (updates 51–53, older attempts 2/1), rather than direct mock ports.
All 56 frontend tests and 21 backend v2 tests pass, including new recovery transport
and real cookie/CSRF route coverage. Incoming response schemas strip unexpected
nested fields. Activation and the remaining Step 9 ownership/snapshot controls stay
pending; this completion does not enable distributed writes.

Peer synchronization Step 6 adds optional `peer_forwarding` observations and
`peer_forwarding_counts` to the existing status contract/proxy and Swagger.
Remote acceptance and last-observed application state remain separate from
database-copy delivery. Progress display and retry now ship with the Step 9 page above.
See [LAN forwarding and recovery](../log-services/docs/ARENA_SYNC_FORWARDING.md).

Step 7 also preserves optional `cloud_subscriptions` and `cloud_pulls` observations
through status/Swagger and the FE read contract. These show separate received,
applied and acknowledged positions without credentials or event payloads. See the
[cloud review](../log-services/docs/ARENA_SYNC_CLOUD.md).

Step 8 adds optional sanitized `snapshots` checkpoints to the FE read contract and
backend status/Swagger schema. Counts and safe state/error codes are retained;
manifests, scopes, row contents and credentials are stripped. Snapshot activation
and review controls are not in the UI yet (status data only). See the
[snapshot recovery review](../log-services/docs/ARENA_SYNC_SNAPSHOTS.md).

- [x] **Configuration → Log Service**, available to super administrators on desktop/mobile.
- [x] Preserve `/admin/v2?section=log_service` on refresh.
- [x] Poll live status every 5 seconds while this page is active; refresh manually.
- [x] Read persisted enable/pause preference, process identity, heartbeat, retry defaults,
  sanitized database integrations and aggregate delivery counts from the Go service.
- [x] Confirm enable/pause, persist the verified operator ID and invalidate only
  the `log_service` query prefix after success.
- [x] Report connection failures, label cached state and disable controls while offline.
- [x] Expose `GET /v2/log/service` and `PUT /v2/log/service/control` in Swagger.
- [x] Database connection tests and integration creation/editing, selected-table
  configuration and per-destination retry forms with confirmation before save.
- [x] Add confirmed whole-transaction manual delivery retry cycles.
- [x] Implement source outbox polling and destination delivery in the Go service.

The live service uses real PostgreSQL records. There is no fabricated
queue activity or seeded destination. A requested process reports `running` when the live delivery runtime is ready,
`degraded` with its safe reason when unavailable, and `paused` when disabled.
The process remains available for management in either state. A lost connection
is shown independently from the last received processing state.

Service credentials live only in ignored service/backend environment files.
The browser uses existing session cookies and CSRF protection. The Go endpoint
is bound to loopback and requires a separate bearer token. Existing scoring
entity models and the published package are unchanged by this integration.

Validation: browser enable/confirm, disconnect/disabled controls, restart/saved
preference and pause/confirm; frontend build, targeted lint and 54 tests pass.
Go race tests cover the real local database and strict control input validation.
The full backend suite still flags two existing issues: an application import
of Zod in `bulk-date-session.ts`, and the unpublished `logs.processed` Prisma
snapshot change. All 13 targeted service adapter and Swagger tests pass.

## Verified database integration workflow

- [x] Add database form with required connection fields, source table selection and retry policy.
- [x] Require a successful test of exact settings; edits reset proof and proofs expire after ten minutes.
- [x] Edit current configuration with a retained saved password or a replacement password.
- [x] Save confirmed immutable revisions; refresh `log_service` reads after each successful POST.
- [x] Keep passwords out of query data, browser storage and mutation variables.
- [x] Create and verify the disabled local `scoring_local_sync` integration with three attempts.
- [x] Initialize/activate integrations, copy selected tables and deliver captured changes.

Implementation and concerns: `../log-services/docs/DATABASE_INTEGRATIONS.md`.
The independent service schema already contains these models; scoring entities
and the npm package require no changes for this configuration workflow.

## Delivery runtime

- [x] Add Initialize and enable with a review dialog and confirmation for the exact revision.
- [x] Show Ready/Enabled after the consistent destination copy commits.
- [x] Add Disable new routing, preserving captured obligations.
- [x] Display recent delivery states, attempts, retry cycles and safe failure metadata.
- [x] Confirm manual retries after destination repairs; invalidate the `log_service` prefix.
- [x] Publish/update shared package 1.0.17 and apply the source migration locally.
- [x] Verify create/update/delete, pause/resume, failed-audit skip, atomic rollback and crash replay.
- [ ] Streaming snapshots above the current memory limits and retention/archive tooling.

Operational details: `../log-services/docs/DELIVERY.md`. A long initialization can
briefly pause source writes; the API bounds its lock wait and returns retryable
503 rather than waiting indefinitely. The private local test integration is
initialized and enabled; processing is running.
