# TODOS from @mustofaonly

## Drawing mechanism

### Schema and migration

- [x] Add `draw.draw_type` and `match_schedule.schedule_type` with enum values
      `pool` and `match`.
- [x] Default both types to `match` and backfill previously unclassified rows
      in the `20261108010000_match_type_defaults` migration.
- [x] Apply the type defaults and uniqueness migration to `scoring_dev` and
      verify an empty schema diff.
- [x] Add `draw.draw_number`, `draw.corner`, and the optional
      `draw.match_schedule_id` foreign key. Read a placement's bracket number
      through the linked match.
- [x] Add `match_schedule.bracket_number`, `schedule_number`, and `next_corner`.
      Resolve `next_bracket_number` from the request to the existing
      `next_match_schedule_id` foreign key.
- [x] Allow `arena`, `date`, `session`, and `schedule_number` to be null
      for unscheduled matches. Keep the existing arena default for omitted values.
- [x] Update the entity package source and both Prisma schemas.
- [x] Add the `20261108000000_draw_schedule_fields` PostgreSQL migration.
- [x] Apply the migration to `scoring_dev` and verify an empty schema diff.
- [x] Verify the new fields with the entity package tests and PostgreSQL
      integration tests.
- [x] Expose the migrated fields in the v2 read schemas and Swagger.
- [x] Publish entity package `1.0.7`, install it in webadmin and the server,
      and use its draw and match schemas directly in v2.
- [x] Add nullable `weight.gender` and implement the package's `WeightDomain`
      category formatter.
- [x] Add event and weight scope to draw placements and remove the unused
      placement snapshot and increment fields.
- [x] Publish entity package `1.0.8`, install it in the server, and apply
      `20261108020000_draw_group_scope` to `scoring_dev`. The schema diff is empty.

### Workflow

- [ ] Define the distinct behavior of `pool` draws and schedules.
- [x] Add the dedicated `POST /v2/draw/group/:id` match draw use case and request schema.
- [x] Add grouped `GET /v2/draw/list` and paginated
      `GET /v2/draw/weight/list/:id` in Swagger. The latter takes a weight ID.
- [x] Validate team ownership, draw numbering, bracket references, and feeder
      corners. Distinguish a bye from a corner awaiting a feeder.
- [x] Allocate the next pool per event and weight and save draw placements,
      schedules, bye advancements, and audit entries in one transaction.
- [x] Add `PUT /v2/match/schedule/:id/assignment` to assign date, session, arena,
      and schedule number. Reject collisions within the same event, weight, pool, and schedule type.
- [x] Bulk-edit schedule numbers and arenas for pending matches in one transaction.
- [x] Protect generated bracket rows from generic updates and deletes.
- [x] Verify bye advancement, concurrent retries, scheduling collisions,
      and audit rollback against PostgreSQL.
- [ ] Add a dedicated redraw workflow.
- [x] Advance winners after a played match through the Finish endpoint.
- [x] Add the paginated candidate list at `GET /v2/draw/participant-team/list`.
      Include the filterable `event_id` and validate membership and category size
      again when saving the draw.
- [x] Return a group ID from the match draw command and read the saved bracket
      at `GET /v2/draw/group/:id`. Publish the shared DTOs in scoring-entities 1.0.9.
- [x] Build the match-only draw UI, including team selection, bracket preview,
      confirmation, saved groups, and a shareable bracket view.
- [x] Build the UI for assigning schedules to pending matches.
- [x] Generate schedules for up to 100 selected knockout pools from the Draws
      page. Support manual arenas, an arena range, and randomized arena order.
- [x] Preview and confirm event-wide numbering, with collision checks, rest-gap
      warnings, audit logs, and Swagger documentation.
- [x] Derive group scheduling status and show assigned schedule numbers in both
      bracket layouts and PDF exports.

### Proposed payload

Drawing scenario will executed per weight group (weight_id), so the **[POST]** `draw/group/:id` endpoint should accept payload like :

```
[blue_corner]
________________
               | [bracket_number] 1
               | ____________________________
               |                            |
_______________|                            |
[red_corner]                                | [bracket_number] 3 <-- [next_bracket_number]
                                            |_____________________________
[blue_corner]                               |
________________                            |
               | [bracket_number] 2         |
               | ___________________________|
               |
_______________|
[red_corner]
```

```
[blue_corner]
________________                                                                                       ___________________
               | [bracket_number] 1                                                                   |
               | ____________________________                             ____________________________|
               |                            |                             |                           |
_______________|                            |                             |                           |___________________
[red_corner]                                | [bracket_number] 3          |
                                            |_____________________________|
[blue_corner]                               |                             |
________________                            |                             |                             __________________
               | [bracket_number] 2         |                             |                            |
               | ___________________________|                             |____________________________|
               |                                                                                       |
_______________|                                                                                       |__________________
[red_corner]
```

```jsonc
{
  "event_id": "value",
  "result": [
    {
      "bracket_number": 1, // stored on the linked match_schedule row
      "teams": [
        {
          "participant_team_id": "<team-a-id>",
          "draw_number": 0, // incremental per group
          "corner": "blue",
        },
        {
          "participant_team_id": "<team-b-id>",
          "draw_number": 1, // incremental per group
          "corner": "red",
        },
      ],
      "next_bracket_number": 3, // resolved to next_match_schedule_id
      "next_corner": "blue", // "blue" | "red" | null
    },
    {
      "bracket_number": 2,
      "teams": [
        {
          "participant_team_id": "<team-c-id>",
          "draw_number": 2,
          "corner": "red",
        },
      ],
      "next_bracket_number": 3,
      "next_corner": "red",
    },
    {
      "bracket_number": 3,
      "teams": [],
      "next_bracket_number": null,
      "next_corner": null,
    },
  ],
}
```

In this example bracket 2 has a bye and advances its team into the red corner of
bracket 3. The blue corner stays pending until bracket 1 has a winner. The draw
use case allocates the pool and saves both tables. The assignment endpoint fills
the arena, date, session, and schedule number for a pending match.


## Match result completion

- [x] Publish the shared finish request and win-reason contract.
- [x] Finish or correct a match and replace its direct destination corner atomically.
- [x] Audit successes and failures and document the endpoint in Swagger.
- [x] Require result and reason selection plus confirmation in the UI.
- [ ] Define automatic downstream result reconciliation after corrections.

## Log Service management simulation

- [x] Authenticated super-admin status/control endpoints and Swagger documentation.
- [x] Private loopback Go connection with backend-only token, request deadline and sanitized responses.
- [x] Persist enable/pause identity in the independent service database.
- [x] Add database connection-test/create/revision and table-selection endpoints; expose them in Swagger.
- [x] Implement River delivery workers, source-log acknowledgement and per-destination retries.
- [x] Publish shared model 1.0.17, migrate `logs.processed` and install transactional source capture.
- [x] Resolve the Prisma/package snapshot drift by publishing the processed/outbox model.
- [x] Resolve the pre-existing Zod application import architecture check (inferred type moved to shared, 2026-11-29).

## Synchronization runtime follow-ups

- [x] Serialize v2 write transactions before row locks and bound bootstrap lock waits.
- [x] Freeze successful audit changes in their source transaction; skip failed audit records.
- [x] Confirm initialization/activation and expose delivery progress/retries through Swagger.
- [x] Preserve source processed=false until all captured destination obligations succeed.
- [ ] Source outbox/receipt retention, large-snapshot streaming and custom mandatory/composite cycles.
- [ ] Explicitly retargeting existing failed obligations across connection revisions.

Current operational rules are in `../../log-services/docs/DELIVERY.md` from this
file's directory (workspace path `log-services/docs/DELIVERY.md`).

## Arena synchronization — Step 3 (2026-11-24)

- [x] Add transaction-local planning/execution intent; Start and Finish use execution.
- [x] Map storage authority errors to a safe WRITE_AUTHORITY_DENIED response.
- [x] Allocate event/arena bindings and ownership grants before distributed record creation (log-services 9.3).
- [x] Coordinate arena reassignment with ownership transfer before peer-mode activation (9.5).
- [x] Define safe winner advancement into a next match owned by another arena:
      enabled peer metadata version 3 projects only its derived corner atomically.
- [x] Verify all UI write flows with peer guards enabled after activation support exists.
      Real HTTP routes with peer mode on (2026-11-29): CRUD, save-draw-group, schedule generation, Start, Finish.

Review: [source capture and ownership](../../log-services/docs/ARENA_SYNC_LOCAL_CAPTURE.md).
Active databases remain in the existing non-peer mode.

## Arena synchronization — Step 5 (2026-11-24)

- [x] Let enabled metadata version 3 handle Finish progression without a direct
      write claiming another arena's execution ownership.
- [x] Preserve ordinary Finish behavior when peer mode/metadata is absent or disabled.
- [x] Verify actual Finish cross-arena projection and whole-transaction rollback
      after projection-audit failure in a disposable PostgreSQL schema.
- [x] Provision baselines/bindings, support unassigned-arena initialization and fence
      topology/arena changes before enabling distributed UI write workflows (9.4/9.5).
- [x] Add local UI notifications after incoming peer commits (plan Step 10: `/v2/changes/stream`).

Review: [incoming application and recovery](../../log-services/docs/ARENA_SYNC_APPLICATION.md).
No public request/response or scoring-entities version changed. Incoming application
requires complete event-wide streams until filtered ordering is implemented.

## Arena synchronization — Step 6 (2026-11-24)

- [x] Preserve optional sanitized peer forwarding counts/progress through the existing
      private status proxy and Swagger without exposing payloads/endpoints/credentials.
- [x] Keep remote accepted/application observations separate from database-copy delivery.
- [x] Verify status contracts with both older service responses and new peer fields.
- [x] Add dedicated peer configuration, retry/refresh and progress UI in plan Step 9.
- [ ] Implement filtered-stream ordering proofs and cloud catch-up before narrow-arena rollout.

Review: [LAN forwarding and recovery](../../log-services/docs/ARENA_SYNC_FORWARDING.md).
No scoring model/package bump is required; active environments/services stay unchanged.

## Arena synchronization — Step 7 (2026-11-27)

- [x] Preserve optional sanitized cloud subscription/pull progress through status proxy and Swagger.
- [x] Keep reception, applied and cloud-acknowledged positions separate; strip private connection/grant fields.
- [x] Verify compatibility with older status responses and the new cloud progress schema.
- [x] Configure/manage these peers and conflict/retry flows in the Step 9 UI.
- [x] Implement bounded baseline recovery and retention in Step 8; activation remains opt-in and requires reviewed provisioning.

Review: [complete-event cloud relay](../../log-services/docs/ARENA_SYNC_CLOUD.md).
The service includes migration 0007; active service/scoring databases remain unchanged.

## Arena synchronization — Step 8 (2026-11-27)

- [x] Preserve optional sanitized snapshot progress through the status proxy and Swagger.
- [x] Strip manifests, scopes, event payloads and protected connection details from status responses.
- [x] Keep existing status responses compatible when snapshot fields are absent.
- [ ] Add confirmed baseline activation/retry, authority recovery and progress controls in Step 9.
      Activation, adoption and fenced authority transfer are done (9.4/9.5); snapshot retry/refresh remains.
- [x] Review shared catalog ownership, prerequisite identity provisioning and capacity before production activation (9.3; 4 096-change groups measured).

Review: [snapshot recovery and retention](../../log-services/docs/ARENA_SYNC_SNAPSHOTS.md).
These are private service/source metadata changes, so no scoring-entities release is required.
Active databases, services and environment files remain unchanged.

## Arena synchronization — Step 9 configuration checkpoint (2026-11-28)

- [x] Add separate super-admin use cases and private adapter methods for saved node/peer metadata.
- [x] Validate exact commands, reuse cookie/CSRF guards and document seven setup/progress actions in Swagger.
- [x] Strip protected configuration fields; return new incoming credentials only through confirmed no-store mutations.
- [x] Keep draft saving and identity verification separate from business permission/ownership activation.
- [x] Preserve frozen groups/destinations and retry history when explicitly retrying failed forwarding.
- [x] Provision new-record ownership and unassigned-arena initialization/transfer before enabling distributed writes.
- [ ] Add confirmed routes/grants/cloud activation, detailed retry history and reviewed incoming/snapshot recovery.
      Confirmed activation is done (9.4); detailed forwarding/cloud/snapshot history and snapshot recovery remain.

Checkpoint 9.2 (2026-11-28):

- [x] Add super-admin incoming queue/history reads with bounded validated pagination and safe projections.
- [x] Add a CSRF-protected confirmed retry for the same failed original; retain receipts, authority fences and history.
- [x] Expose all three recovery operations in Swagger and verify actor propagation/authorization.
- [x] Complete 9.2: verify cookie/CSRF/origin guards, non-admin rejection, safe nested responses, 409/503 handling and private-service request isolation.
- [x] Reject unexpected retry query parameters before forwarding; keep input schemas strict and response projections sanitized.
- [ ] Add snapshot refresh/retry, remaining delivery histories and confirmed distributed activation.

Review: [incoming recovery](../../log-services/docs/ARENA_SYNC_RECOVERY_MANAGEMENT.md).
The user confirmed one planning owner for shared catalogs; trusted provisioning is still pending.

Review: [peer management checkpoint](../../log-services/docs/ARENA_SYNC_MANAGEMENT.md).
Service migration 0009 is private infrastructure; no scoring model/package release is needed.
The active service database and deployment configuration were not migrated or activated.

## Frontend build observations (2026-11-28)

- [ ] Resolve the existing `/v2/main.svg` asset reference; Vite leaves it for runtime resolution.
- [ ] Review the large legacy admin bundle separately from peer management; the build passes with a chunk-size warning.

## Arena synchronization — checkpoints 9.3–9.5, Steps 10–11 (2026-11-29)

- [x] Authority registry proxies, first planning-owner assignment and fingerprints (Swagger, super-admin/CSRF).
- [x] Peer mode status, record adoption, enable and confirmed peer activation proxies.
- [x] Fenced arena execution transfer proxy.
- [x] `GET /v2/changes/stream` (authenticated SSE) fed by one PostgreSQL LISTEN connection with reconnect/resync.
- [x] Map sync limits to actionable errors: `SYNC_TRANSACTION_TOO_LARGE` (54000), `SYNC_OWNER_NOT_ASSIGNED` (42704).
- [x] `npm run pg:migrate` refuses migrations that drop/alter/redefine `log_service_peer_*` objects
      (`scripts/check-service-objects.cjs`; also usable on a generated diff via stdin).
- [x] Scoring-owned audit capture lookups no longer cast the CHAR(26) key: published scoring-entities 1.0.18
      (`log-service-outbox-indexed-lookups.sql`), FE/BE bumped, migration `20261129000000_log_capture_indexed_lookups`
      applied to local `scoring_local` (2026-11-29). Same capture graph; index scans instead of sequential scans.
- [x] Browser verification of the Ownership tab, arena dialog and live refresh (Playwright, 14/14, desktop + phone dark).

Reviews: `log-services/docs/ARENA_SYNC_AUTHORITY.md`, `ARENA_SYNC_ACTIVATION.md`, `ARENA_SYNC_DELEGATION.md`,
`ARENA_SYNC_NOTIFICATIONS.md`, `ARENA_SYNC_OPERATIONS.md`.
