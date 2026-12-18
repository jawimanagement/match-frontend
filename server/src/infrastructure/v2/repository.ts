import { scoringTransaction } from "./transaction";
import { recordMatchCall } from "./match/record-call";
import { listMatchScheduleSchema, type DataTableRequest, type ListMatchSchedule } from "@musthida/scoring-entities";
import { sessionWrites } from "./security-lock";
import { databaseError } from "../../shared/v2/errors";
import type { Knex } from "knex";
import bcrypt from "bcrypt";
import {
  ApiError,
  type AuditContext,
  type Entity,
  type Principal,
  type SessionCache,
} from "../../domain/v2/contracts";
import type { EntityPort } from "../../application/v2/entities";
import type { Resource } from "../../shared/v2/resources";
import { AuditWriter, redact } from "./audit";
import { validateWriteRelationships } from "./relationship-validation";
import { applyListFilters, applyListOrder } from "./list-query";
import { joinDrawPlacementFilters } from "./draw/placement-query";

export type Database = Knex | Knex.Transaction;
export type Row = Record<string, unknown>;
/** Collect distinct string foreign keys for one batched lookup. */
const ids = (rows: Row[], key: string) => [
  ...new Set(
    rows
      .map((row) => row[key])
      .filter((value): value is string => typeof value === "string"),
  ),
];
/** Index related rows by ID so hydration can avoid repeated scans. */
const index = (rows: Row[]) =>
  new Map(rows.map((row) => [String(row.id), row]));
/** Run sequentially on a single transaction connection and concurrently on the pool. */
async function batch(
  db: Database,
  tasks: (() => Promise<Row[]>)[],
): Promise<Row[][]> {
  if (db.isTransaction) {
    const rows: Row[][] = [];
    for (const task of tasks) rows.push(await task());
    return rows;
  }
  return Promise.all(tasks.map((task) => task()));
}
/** Load related rows by ID without issuing a query for an empty key set. */
async function related(db: Database, table: string, values: string[]) {
  return values.length ? db<Row>(table).whereIn("id", values).select("*") : [];
}
/** Project team names and participant IDs for all corners in the response page. */
async function readScheduleCorners(db: Database, teamIds: string[]) {
  if (!teamIds.length) return [];
  const teams: NonNullable<ListMatchSchedule["red_corner_info"]>[] = await db("participant_team as t")
    .join("contingent as c", "c.id", "t.contingent_id")
    .leftJoin("participant as p", "p.participant_team_id", "t.id")
    .leftJoin("athletes as a", "a.id", "p.athletes_id")
    .whereIn("t.id", teamIds)
    .groupBy("t.id", "c.name")
    .select("t.id as participant_team_id", "c.name as contingent", db.raw(`
      coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', a.name) order by p.id)
        filter (where p.id is not null), '[]'::jsonb) as participants
    `));
  return teams;
}
/** Build response relations in batches and strip user/session credentials. */
export async function hydrate(
  db: Database,
  table: string,
  rows: Row[],
): Promise<Entity[]> {
  if (!rows.length) return [];
  let result = rows.map((row) => ({ ...row }));
  if (table === "users") {
    const roles = index(await related(db, "roles", ids(rows, "roles_id")));
    result = rows.map((row) => {
      const { password: _password, ...safe } = row;
      return { ...safe, roles_info: roles.get(String(row.roles_id)) };
    });
  } else if (table === "weight") {
    const [categories, groups, classes] = await batch(db, [
      () => related(db, "category", ids(rows, "category_id")),
      () => related(db, "age_group", ids(rows, "age_group_id")),
      () => related(db, "weight_class", ids(rows, "weight_class_id")),
    ]);
    const c = index(categories),
      g = index(groups),
      w = index(classes);
    result = rows.map((row) => ({
      ...row,
      category_info: c.get(String(row.category_id)),
      age_group_info: g.get(String(row.age_group_id)),
      weight_class_info: row.weight_class_id
        ? w.get(String(row.weight_class_id))
        : null,
    }));
  } else if (table === "participant_team") {
    const [weights, contingents] = await batch(db, [
      () => related(db, "weight", ids(rows, "weight_id")),
      () => related(db, "contingent", ids(rows, "contingent_id")),
    ]);
    const w = index(await hydrate(db, "weight", weights)),
      c = index(contingents);
    result = rows.map((row) => ({
      ...row,
      weight_info: w.get(String(row.weight_id)),
      contingent_info: c.get(String(row.contingent_id)),
    }));
  } else if (table === "participant") {
    const [teams, athletes] = await batch(db, [
      () => related(db, "participant_team", ids(rows, "participant_team_id")),
      () => related(db, "athletes", ids(rows, "athletes_id")),
    ]);
    const t = index(await hydrate(db, "participant_team", teams)),
      a = index(athletes);
    result = rows.map((row) => {
      const team = t.get(String(row.participant_team_id)),
        athlete = a.get(String(row.athletes_id));
      const weight = team?.weight_info as Row | undefined;
      return {
        ...row,
        participant_team_info: team,
        athletes_info: athlete,
        name: athlete?.name,
        national_id: athlete?.national_id,
        gender: athlete?.gender,
        contingent: (team?.contingent_info as Row | undefined)?.name,
        category: (weight?.category_info as Row | undefined)?.name,
      };
    });
  } else if (table === "match_schedule") {
    const teamIds = [...new Set(["red_corner", "blue_corner", "winner"].flatMap(key => ids(rows, key)))];
    const [weightRows, cornerRows, callRows] = await batch(db, [
      () => related(db, "weight", ids(rows, "weight_id")),
      () => readScheduleCorners(db, teamIds),
      () => db("match_schedule_calls")
        .whereIn("match_schedule_id", ids(rows, "id"))
        .orderBy("call_count").orderBy("id").select("match_schedule_id", "call_count", "created_at"),
    ]);
    const weights = index(await hydrate(db, "weight", weightRows));
    const corners = new Map(cornerRows.map(row => [row.participant_team_id, row]));
    // A call can have two storage rows. Keep the earliest timestamp for each number.
    const calls = new Map<unknown, Map<number, number>>();
    for (const row of callRows) {
      const history = calls.get(row.match_schedule_id) ?? new Map<number, number>();
      const count = Number(row.call_count);
      const createdAt = Date.parse(String(row.created_at));
      if (!Number.isFinite(createdAt))
        throw new ApiError(503, "INVALID_CALL_TIMESTAMP", "A stored match call has an invalid timestamp.");
      history.set(count, Math.min(history.get(count) ?? createdAt, createdAt));
      calls.set(row.match_schedule_id, history);
    }
    result = rows.map(row => ({
      ...listMatchScheduleSchema.parse({
        ...row,
        red_corner_info: corners.get(String(row.red_corner)) ?? null,
        blue_corner_info: corners.get(String(row.blue_corner)) ?? null,
        winner_info: corners.get(String(row.winner)) ?? null,
        calls: Array.from(calls.get(row.id) ?? [], ([count, created_at]) => ({ count, created_at })),
      }),
      weight: weights.get(String(row.weight_id)),
    }));
  } else if (table === "user_login") {
    result = rows.map((row) => {
      const { token: _token, refresh_token: _refresh, ...safe } = row;
      return safe;
    });
  }
  return result as Entity[];
}
/** Bind resource metadata, actor scope and audit context to one PostgreSQL adapter. */
export function createEntityRepository(
  db: Knex,
  def: Resource,
  principal: Principal,
  context: AuditContext,
  audit: AuditWriter,
  cache: SessionCache,
): EntityPort {
  /** Restrict user and session reads before pagination for non-admin callers. */
  const scope = () => {
    const builder = db<Row>(def.table);
    if (principal.user_info.roles_info.level !== 1 && def.table === "users")
      builder.where("id", principal.user_info.id);
    if (
      principal.user_info.roles_info.level !== 1 &&
      def.table === "user_login"
    )
      builder.where("users_id", principal.user_info.id);
    return builder;
  };
  /** Apply validated filters and search using the registry's safe SQL columns. */
  const query = (params: DataTableRequest) => {
    const builder = scope();
    if (def.table === "participant")
      builder
        .join("athletes as qa", "qa.id", "participant.athletes_id")
        .join(
          "participant_team as qt",
          "qt.id",
          "participant.participant_team_id",
        )
        .join("contingent as qc", "qc.id", "qt.contingent_id")
        .join("weight as qw", "qw.id", "qt.weight_id")
        .join("category as qcat", "qcat.id", "qw.category_id");
    if (def.table === "participant" && (
      params.columns.some(({ column, sortDir }) => column === "verification_status" && sortDir) ||
      params.filter?.some(filter => filter.column === "verification_status")
    )) {
      builder.joinRaw(`
        left join lateral (
          select coalesce((
            select verification.status::text
            from weight_verification as verification
            where verification.participant_team_id = qt.id
              and verification.weight_id = qt.weight_id
            order by verification.id desc
            limit 1
          ), 'unverified') as status
        ) as qv on true
      `);
    }
    if (def.table === "match_schedule")
      builder.join("weight as qw", "qw.id", "match_schedule.weight_id");
    if (def.table === "draw") joinDrawPlacementFilters(builder);
    return applyListFilters(builder, def, params);
  };
  /** Read one visible row and hydrate its response shape. */
  const read = async (id: string) => {
    const row = await scope().where("id", id).first();
    return row ? (await hydrate(db, def.table, [row]))[0] : null;
  };
  /** Apply the same stable ordering and page bounds to collection and datatable reads. */
  const readPage = (params: DataTableRequest) =>
    applyListOrder(query(params), def, params)
      .orderBy(`${def.table}.id`, "asc")
      .limit(params.limit)
      .offset(params.offset)
      .select(`${def.table}.*`);
  /** Commit an audited write, then invalidate affected sessions; record failure separately after rollback. */
  async function writeLocked(
    operation: "create" | "update" | "delete",
    input: Entity,
  ): Promise<Entity | boolean> {
    let revokedUsers: string[] = [];
    try {
      // Lock, validate and persist the row and its success audit atomically.
      const result = await scoringTransaction(db, async (trx) => {
        const before =
          operation === "create"
            ? null
            : await trx<Row>(def.table)
                .where({ id: input.id })
                .forUpdate()
                .first();
        if (operation !== "create" && !before)
          throw new ApiError(404, "NOT_FOUND", "Record not found");
        const bracketManaged =
          (def.table === "match_schedule" && before?.bracket_number != null) ||
          (def.table === "draw" && before?.match_schedule_id != null);
        if (bracketManaged) {
          throw new ApiError(409, "BRACKET_MANAGED", "Bracket records must be changed through their workflow");
        }
        if (
          operation === "delete" &&
          def.table === "users" &&
          input.id === principal.user_info.id
        )
          throw new ApiError(
            409,
            "CURRENT_USER",
            "You cannot delete your current account",
          );
        if (
          def.table === "roles" &&
          before?.level === 1 &&
          (operation === "delete" || input.level !== 1)
        )
          throw new ApiError(
            409,
            "SUPER_ADMIN_ROLE",
            "The super-admin role cannot be removed or downgraded",
          );
        if (
          def.table === "users" &&
          input.id === principal.user_info.id &&
          input.roles_id &&
          input.roles_id !== principal.user_info.roles_id
        )
          throw new ApiError(
            409,
            "CURRENT_ROLE",
            "Change your current role from another administrator account",
          );
        if (def.table === "match_schedule_calls" && operation === "create")
          return recordMatchCall(trx, input, context, audit);
        const data: Row = { ...(before ?? {}), ...input };
        if (operation !== "delete") {
          if (def.table === "match_schedule" && data.status === "running" &&
              (before?.status !== "running" || data.events_id !== before.events_id || data.arena !== before.arena))
            throw new ApiError(409, "USE_START_MATCH", "Use Start match to make a match running.");
          if (def.table === "match_schedule_calls" && before &&
              ["match_schedule_id", "participant_team_id", "call_count"].some(key => data[key] !== before[key]))
            throw new ApiError(409, "CALL_IMMUTABLE", "An existing call keeps its match, participant team and call number.");
          await validateWriteRelationships(trx, def.table, data);
          if (def.table === "users" && input.password)
            data.password = await bcrypt.hash(String(input.password), 10);
          if (def.table === "draw") {
            const team = await trx<Row>("participant_team")
              .where({ id: data.participant_team_id })
              .forShare()
              .first("events_id", "weight_id");
            if (!team)
              throw new ApiError(
                409,
                "TEAM_MISSING",
                "Participant team does not exist",
              );
            if (
              (data.events_id !== undefined && data.events_id !== team.events_id) ||
              (data.weight_id != null && data.weight_id !== team.weight_id)
            ) {
              throw new ApiError(409, "TEAM_MISMATCH", "Draw scope must match the participant team");
            }
            data.events_id = team.events_id;
            if (data.weight_id === undefined) data.weight_id = team.weight_id;
          }
          if (def.table === "weight_verification") {
            data.verified_by =
              data.status === "pending" ? null : principal.user_info.id;
            data.verified_at = data.status === "pending" ? null : new Date();
          }
          if (def.columns.includes("increment"))
            data.increment =
              operation === "create" ? 1 : Number(before?.increment ?? 0) + 1;
          const persisted = Object.fromEntries(
            def.columns
              .filter((column) => data[column] !== undefined)
              .map((column) => [
                column,
                def.json.includes(column)
                  ? JSON.stringify(data[column])
                  : data[column],
              ]),
          );
          if (operation === "create") await trx(def.table).insert(persisted);
          else {
            delete persisted.id;
            await trx(def.table).where({ id: input.id }).update(persisted);
          }
        } else await trx(def.table).where({ id: input.id }).delete();
        if (def.table === "users") revokedUsers = [input.id];
        if (def.table === "roles" && operation === "update")
          revokedUsers = (
            await trx("users").where({ roles_id: input.id }).select("id")
          ).map((row) => String(row.id));
        if (revokedUsers.length)
          await trx("user_login").whereIn("users_id", revokedUsers).delete();
        await audit.success(
          trx,
          def.table,
          input.id,
          operation,
          {
            before: redact(before),
            after: operation === "delete" ? null : redact(data),
          },
          context,
        );
        return operation === "delete"
          ? true
          : (await hydrate(trx, def.table, [data]))[0];
      });
      for (const user of revokedUsers) cache.removeUser(user);
      return result;
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure(
        def.table,
        input.id,
        operation,
        { attempted: input },
        context,
        mapped.code,
      );
      throw mapped;
    }
  }
  /** Serialize identity writes with session changes while allowing unrelated CRUD to run concurrently. */
  const write = (operation: "create" | "update" | "delete", input: Entity) =>
    ["users", "roles"].includes(def.table)
      ? sessionWrites.run(() => writeLocked(operation, input))
      : writeLocked(operation, input);
  return {
    /** Create a row through the audited write path. */
    save: (input) => write("create", input) as Promise<Entity>,
    /** Update a row through the audited write path. */
    update: (input) => write("update", input) as Promise<Entity>,
    /** Delete a row through the audited write path. */
    delete: (id) => write("delete", { id }) as Promise<boolean>,
    getById: read,
    /** Read a bounded, stably sorted collection with hydrated relations. */
    async all(params) {
      return hydrate(db, def.table, await readPage(params));
    },
    /** Return a page and separate total using the same scope and filters. */
    async list(params) {
      const [count, rows] = await Promise.all([
        query(params).count({ total: "*" }).first(),
        readPage(params),
      ]);
      return {
        items: await hydrate(db, def.table, rows),
        total: Number(count?.total ?? 0),
      };
    },
  };
}
