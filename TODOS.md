# Scoring entities integration

The frontend and server use `@musthida/scoring-entities` 1.0.6 for the
compatible entity fields, option responses, table primitives, and validation.
`src/domain/entities.ts` and `server/src/domain/entities.ts` describe the
**existing admin wire format**, using projections of the package types plus
explicit local extensions. They are not full canonical entities. The server's
`infrastructure/validation` entity modules re-export the full package schemas.

The following features remain in place temporarily. Do not delete their local
implementations until the shared package covers their behavior and the existing
data can be migrated safely.

## Entity and storage migration

[ ] Migrate existing UUID records and foreign keys before validating persisted
IDs with the full entity schemas, which require 26-character IDs. Include the
scoring service, category constants, browser sessions, imports, and existing
databases in the migration. The current Knex migrations are still authoritative
for the running admin database; the package's Prisma schema is a different
layout, not a drop-in migration.
[ ] Move event-contingent and participant persistence to the package layout.
Admin currently uses `event_kontingen`, `event_peserta`, `event_detail`, and
`group_id`; the package uses event-owned contingents, separate `athletes`,
`peserta`, `peserta_team`, and `weight`. `ParticipantTeamModel` owns
`events_id`, `kontingen_id`, and `weight_id`; `ParticipantModel` owns athlete
membership via `peserta_team_id`. Existing imports have no required NIK or normalized
weight record. Do not invent NIKs, external IDs, or weight data during conversion.
[ ] Add shared admin create/update and option contracts so both apps can replace
their local wire projections. Full entity schemas require fields that the
existing forms do not collect. Current writes validate the package's supported
name/arena fields without discarding legacy fields.

## Features missing from the shared contracts

[ ] Events: date ranges, certificate prefixes, dashboard counts, workbook
import/reset operations, and the arena-as-text form payload. The shared event
supports a nullable arena; the admin editor still requires a positive arena.
[ ] Contingents: enabled/paid status, event-specific enrollment and status
toggles, registration counts, and the existing camelCase save payload.
[ ] Athletes/registrations: team membership operations, group reassignment, status toggles,
legacy gender IDs and gender lookup, and joined category/group/class details.
The package's `ParticipantModel.valid` is not an equivalent for all these statuses.
[ ] Categories: UUID lookup constants, pemasalan/subcategory variants,
`is_tanding`, event-specific timing, minimum/maximum team membership, and
category filtering. Package `code` values do not represent every existing
variant; retain the category configuration until a complete mapping exists.
[ ] Draws: battle/pool commands, grouping, draw numbering, duplicate prevention,
team grouping, and bracket generation/progression. `DrawModel` is a record
schema, not an implementation of those operations.
[ ] Schedules: adapt partai, ordering, byes, win-by values, and pool/battle
generation operations. The shared schedule now includes date/session, winner
progression, and status fields, but uses string qualification, session enums,
and a different properties document. Preserve current behavior until stored
values and scoring-service payloads are explicitly converted.
[ ] Scoring: legacy jurus definitions, judge verification/majority decisions,
per-corner aggregate totals, penalties, match state, and realtime messages.
Shared score/final-score records cannot replace the existing aggregate or
websocket protocol directly.
[ ] Medal rules, standings/MVP calculations, and dashboard summaries still
need operation contracts. The package now includes `WinnerModel` for result
records; it does not implement medal-rule aggregation or MVP calculations.
[ ] Authentication: legacy email and numeric/string role IDs, PIN login,
session-ID-as-public-user-ID, termination, and online-user records. Shared
users/sessions require different role links, refresh tokens, and expiry data.
[ ] Audit logs: current `log_table` snapshots, insert/update/delete operations,
and Date timestamps differ from shared append-style logs and numeric times.

## Transport compatibility

[ ] Coordinate table protocol migration across the frontend and server:
package columns use `column` (admin uses `name` plus `sortable`), filters have
explicit operators, and responses use `items` (admin uses `list`). Shared
pagination, search, sorting, and total types are already reused through adapters.
[ ] Add response `code` consistently to all admin endpoints before adopting
the complete shared response envelopes. Current adapters reuse the supported
fields and preserve the existing response shape.
[ ] Type the remaining legacy joined table rows and scoring responses; generic
`DataResponse` still defaults to `any` for unmigrated screens. New option and
info endpoints use explicit response types.
[x] Align the all-athletes projection with the athlete entity's `national_id`
field in 1.0.6. Participant details now use the package's corrected nested
`participant_team_info`, which contains `weight_info` and `kontingen_info`.

## Version 1.0.5 integration

[x] Upgrade frontend and server manifests and lockfiles to 1.0.5.
[x] Derive event and contingent references from `ParticipantTeamModel` rather
than the removed fields on `ParticipantModel`.
[x] Expose the canonical participant/team schemas from server validation.
[x] Remove the 1.0.4 module-entry repair hooks; 1.0.5 loads directly in
both ESM and CommonJS.
[ ] Migrate the existing database and API to normalized team records. The
legacy `event_peserta.group_id` identifies a team;
`event_peserta.peserta_id` identifies an athlete row and must not simply be
renamed to `peserta_team_id`. Competition data currently comes through
`event_detail` and `event_kontingen`, and cannot be parsed directly as a
canonical `participant_team_info` snapshot without the database migration above.

## Weight and undian compatibility

[x] Expose `/weight/list`, `/weight/all`, and `/weight/edit-properties` as
aliases of the existing event-detail service. The old `/event/detail/*`
endpoints remain available. Frontend weight actions and tables use the aliases.
[x] Expose `/undian/battle/*` and `/undian/pool/*` aliases of lotting routes.
Frontend draw actions/tables use undian; the old lotting routes remain valid.
[x] Include `weight.id` and `weight.category_info.{id,name,code}` in legacy
event-detail/weight responses. This is a selection projection, not a full
`WeightModel`; external IDs and weight bounds are not invented.
[x] Select Dewan/Nilai Tanding or Seni components from
`weight.category_info.code`, including active schedules and announcer frames.
Use `tunggal`, `regu`, and `jurus_baku` for the existing Tunggal/Regu judging
form; use `ganda` and `solo_kreatif` for the Ganda/Solo form. Category IDs
remain identifiers for scoring-service URLs, not component selectors.
[x] Handle unknown explicit codes without silently opening the Tanding UI.
[ ] Add/backfill canonical category codes when migrating the legacy database.
Its current kategori table has no code column; the event-detail adapter maps
known legacy category names to shared codes and returns null for unknown names.
[ ] Update the separate scoring service's schedule responses and announcer
frames to consistently include `weight.category_info.{id,code}`. Until then,
the UI supports its known legacy category UUIDs as a boundary fallback.
[ ] Retain subtype-specific UUID configuration on the server until timing,
pemasalan variants, and other rules are represented separately from the six
shared category codes. The component-family mapping does not replace those
finer-grained rules or change existing SQL filter/table names.

## English package API (1.0.6)

[x] Install the published 1.0.6 package in frontend and server and update both
lockfiles. Canonical imports now use Category, AgeGroup, WeightClass,
Contingent, Participant, ParticipantTeam, MatchSchedule, and Draw names.
[x] Update canonical participant/team validation module paths to English and
expose the new schedule/lifecycle schemas. Legacy request keys are confined
to the existing admin wire/storage adapters.
[x] Produce `weight.category_info` and resolve category selection from that
English field first. Incoming `kategori_info`, `kategori_id`, and `kategoriID`
remain supported for the separate scoring service and saved browser state.
[x] Use `categoryID` in new UI state/action parameters without changing the
external scoring-service URLs. Keep the silat category/score enum values.
[x] Add `/draw/*` aliases and use draw actions/tables in the frontend. Existing
`/undian/*` and `/lotting/*` routes/import aliases stay available.
[ ] This release has breaking exported-name and payload changes despite the
patch increment performed by the requested commit.sh. Other consumers must
follow the package's `NAMING_MIGRATION.md`; do not upgrade them blindly.
[ ] Migrate legacy physical tables/columns with reviewed, data-preserving SQL
renames and backfills. Existing `jadwal`, `event_peserta`, `event_detail`,
`kontingen`, `group_id`, and related keys are still used by the running admin
database. A legacy `peserta_id` identifies an athlete; it must not be renamed
to `participant_team_id` without resolving team membership.
[ ] Convert existing schedule aggregate `score` JSON into the new `properties`
corner status/score/winner structure. Map numeric `sesi` and `cualification`
to canonical `session` and `qualification`, and populate audit/timestamp fields
before using complete MatchScheduleModel validation on stored schedules.
[ ] Implement/migrate match calls, weight verification/calls, and winner writes
using the new canonical schemas. The package supplies records/repositories,
not existing admin CRUD endpoints or data migration logic for these features.
[ ] Populate nullable-but-required `avatar` and `flag` payload keys where full
athlete/contingent models are used, and migrate `nik` to `national_id` in other
clients. All-athlete projections now use national_id instead of external_id.
[ ] Reconcile timestamp formats when adopting new tables: verification uses a
Date, calls use strings, and schedule/score audit timestamps use numbers. These
public shapes were preserved rather than silently converted by the rename.
[ ] The Prisma template now makes required Zod relationships required in the
database too. Backfill any previously nullable references before deployment.

## PostgreSQL connection and migration

[x] Add an independent PostgreSQL Knex connection using the configured `DB_*`
variables, with a PostgreSQL driver, bounded pool, and connection timeout.
[x] Add a reviewed 1.0.6 Prisma schema snapshot and initial SQL migration for
the 21 canonical tables, enums, indexes, and foreign keys. PostgreSQL migration
history is separate from the existing MySQL/Knex history.
[x] Add `pg:check`, `pg:validate`, `pg:migrate`, `pg:migrate:status`, and
read-only `pg:migrate:diff` commands, with connection/configuration tests.
[ ] Port and wire the existing repository operations to PostgreSQL before
switching application traffic. Current repositories use MySQL-specific SQL,
legacy schemas, UUIDs, and aggregate score payloads; the new canonical database
does not automatically migrate or replace those records.
[ ] Update the checked-in PostgreSQL schema snapshot through a reviewed new
migration when changing the entities package. Preserve applied SQL history.

[x] Provision the VM's `scoring_dev` database and matching application role
from the configured environment credentials. The role owns its new database
and has no superuser, CREATEDB, or CREATEROLE privileges.
[x] Apply `20261107000000_initial_entities` to the new PostgreSQL database;
verify 21 entity tables, completed migration history, application login, and
an empty schema diff on 2026-11-07. Existing MySQL records were not migrated.

## Independent API v2

[x] Add `/v2` PostgreSQL CRUD/read/list endpoints for all canonical business
entities, independent use cases with narrow repository ports, validated inputs,
bounded queries, hydrated relations, and local Swagger at `/v2/docs/`.
Logs are read-only; sessions are managed by authentication and revocation.
[x] Add HTTP-compatible cookie JWTs, CSRF/origin checks, password-free user
claims/helper, refresh rotation/replay detection, and PostgreSQL-backed session
revocation with a bounded in-process cache. No Redis is required.
[x] Bootstrap the initial PostgreSQL super administrator (level 1), apply v2
indexes, and keep generated signing secrets in ignored `.env.v2.local`.
[x] Audit successful writes atomically and failed operations separately, with
credential redaction and a private local JSONL spool when PostgreSQL is unavailable.
[x] Verify all 21 resources, CRUD deletion/relations, legacy routes, audited
rollback, cookie/revocation flows, and offline Swagger assets: 50 tests pass.
[x] Document startup, HTTP/LAN origins, revocation and deployment limits in
`server/docs/v2/`. Add a smaller `start:v2` runtime without legacy MySQL imports.
[ ] Define the permission matrix and event/arena/query scoping. Until then,
business entities require authentication; identity management/audit are restricted.
[ ] Define future `/v2/public/events/...` and `/v2/public/users/...` contracts.
The public namespace is reserved; no anonymous business endpoints are enabled.
[ ] Switch the frontend to v2 only after explicit workflow/data migration work.
Legacy `/api` and its frontend client retain their contracts. CRUD does not port
spreadsheet imports, automatic bracket/pool generation, progression orchestration,
medal/MVP reports, timer configuration or realtime scoring/socket integration.
[ ] Implement the separate fallback/synchronization service, including replay
deduplication, ordering, acknowledgements, disk rotation and conflict handling.
The audit increment is not a cross-instance version vector.
[ ] Run representative sustained score-write/data-volume tests on the target
3 GB machine alongside the production UI, PostgreSQL and log service. A small
integration test measured 133 MiB API-process RSS; this is not total system usage.
[ ] For offline deployments, configure a local PostgreSQL service. The current
VM endpoint requires network access; dependencies must be installed beforehand.
[ ] Coordinate session invalidation before running multiple API processes or
allowing sync/direct SQL to change users/roles. The current cache is single-process;
external identity changes require API notification/restart, or claims can remain
valid until access-token expiry. Refresh calls must be single-flight on each client.
