import type { DataTableRequest } from "@musthida/scoring-entities";
import type { Knex } from "knex";
import { listDrawAthletesResponseSchema, weightModelSchema } from "@musthida/scoring-entities";
import type { DrawGroupRow, DrawListRepository } from "../../../application/v2/draw/list-draw";
import { drawCandidateQueryFields, drawGroupQueryFields } from "../../../shared/v2/draw-list-query";
import { resourceByTable } from "../../../shared/v2/resources";
import { applyListFilters, applyListOrder } from "../list-query";
import { joinDrawPlacementFilters } from "./placement-query";
import { drawTeamQuery } from "./team-eligibility";

interface GroupScope {
  events_id: string;
  weight_id: string;
  pool: number;
  draw_type: "match";
}

const groupWeight = `to_jsonb(w) || jsonb_build_object(
  'category_info', to_jsonb(c), 'age_group_info', to_jsonb(ag),
  'weight_class_info', to_jsonb(wc)
) as weight`;

/** Group placements before pagination and prefer an immutable bracket placement as the ID. */
function groupQuery(db: Knex, query?: DataTableRequest, scope?: GroupScope) {
  const groups = db("draw as d")
    .leftJoin("participant as p", "p.participant_team_id", "d.participant_team_id")
    .leftJoin("match_schedule as dm", "dm.id", "d.match_schedule_id")
    .whereNotNull("d.weight_id")
    .groupBy("d.events_id", "d.weight_id", "d.pool", "d.draw_type")
    .select("d.events_id", "d.weight_id", "d.pool", "d.draw_type")
    .select(db.raw(`
      coalesce(min(d.id::text) filter (where dm.bracket_number is not null), min(d.id::text)) as id,
      bool_or(dm.bracket_number is not null) as has_bracket,
      coalesce(min(d.created_at) filter (where dm.bracket_number is not null), min(d.created_at)) as drawed,
      coalesce(nullif(count(distinct d.participant_team_id) filter (where dm.bracket_number is not null), 0),
        count(distinct d.participant_team_id)) as team_count
    `))
    .countDistinct({ athletes_count: "p.athletes_id" });
  if (scope) groups.where({
    "d.events_id": scope.events_id, "d.weight_id": scope.weight_id,
    "d.pool": scope.pool, "d.draw_type": scope.draw_type,
  });

  const builder = db.from(groups.as("g"))
    .join("weight as w", "w.id", "g.weight_id")
    .join("category as c", "c.id", "w.category_id")
    .join("age_group as ag", "ag.id", "w.age_group_id")
    .leftJoin("weight_class as wc", "wc.id", "w.weight_class_id");
  if (query?.columns.some(({ column, sortDir }) => column === "match_status" && sortDir) || query?.filter?.some(filter => filter.column === "match_status")) {
    builder.joinRaw(`
      left join lateral (
        select case
          when count(*) = 0 then 'unassigned'
          when bool_or(m.status = 'running') then 'running'
          when bool_and(m.status = 'finished') then 'finished'
          else 'pending'
        end as status
        from match_schedule as m
        where m.events_id = g.events_id and m.weight_id = g.weight_id
          and m.pool = g.pool and m.schedule_type::text = g.draw_type::text
      ) as s on true
    `);
  }
  return query ? applyListFilters(builder, drawGroupQueryFields, query) : builder;
}

/** Select and convert the projection shared by group lists and bracket details. */
function groupRows(db: Knex, query?: DataTableRequest, scope?: GroupScope) {
  return groupQuery(db, query, scope)
    .select("g.id", "g.weight_id", "g.pool", "g.athletes_count", "g.team_count", "g.drawed")
    .joinRaw(`left join lateral (
      select count(*) as match_count,
        count(*) filter (where m.arena is not null and m.schedule_number is not null) as scheduled_match_count
      from match_schedule as m
      where m.events_id = g.events_id and m.weight_id = g.weight_id
        and m.pool = g.pool and m.schedule_type::text = g.draw_type::text
        and m.bracket_number is not null
        and not (m.status = 'finished' and m.winner is not null
          and (m.blue_corner is null or m.red_corner is null))
    ) as schedule_counts on true`)
    .select("schedule_counts.match_count", "schedule_counts.scheduled_match_count")
    .select(db.raw(groupWeight));
}

/** Normalize PostgreSQL aggregates and validate the hydrated weight. */
function groupRow(row: DrawGroupRow): DrawGroupRow {
  return {
    ...row, athletes_count: Number(row.athletes_count), team_count: Number(row.team_count),
    match_count: Number(row.match_count), scheduled_match_count: Number(row.scheduled_match_count),
    drawed: Number(row.drawed), weight: weightModelSchema.parse(row.weight),
  };
}

/** Bind draw list queries to PostgreSQL with fixed scopes and allowlisted filters. */
export function createDrawListRepository(db: Knex): DrawListRepository {
  const drawFields = resourceByTable.get("draw")!;

  return {
    /** Page grouped rows and load their canonical weight projections. */
    async listGroups(query) {
      const [count, rows] = await Promise.all([
        groupQuery(db, query).count({ total: "*" }).first(),
        applyListOrder(groupRows(db, query), drawGroupQueryFields, query)
          .orderBy("g.id")
          .limit(query.limit)
          .offset(query.offset),
      ]);
      return {
        total: Number(count?.total ?? 0),
        items: rows.map(groupRow),
      };
    },
    /** Page placements for the path weight ID without letting filters broaden its scope. */
    async listAthletes(weightId, query) {
      const scoped = applyListFilters(
        joinDrawPlacementFilters(db("draw").where("draw.weight_id", weightId)),
        drawFields,
        query,
      );
      const [count, rows] = await Promise.all([
        scoped.clone().count({ total: "*" }).first(),
        applyListOrder(scoped.clone(), drawFields, query)
          .orderBy("draw.id").limit(query.limit).offset(query.offset).select("draw.*"),
      ]);
      return {
        total: Number(count?.total ?? 0),
        items: rows.map(row => listDrawAthletesResponseSchema.parse(row)),
      };
    },
    /** Filter candidate teams before pagination, including derived valid and drawn flags. */
    async listCandidates(query) {
      const base = applyListFilters(drawTeamQuery(db)
        .join("contingent as ct", "ct.id", "t.contingent_id")
        .join("age_group as ag", "ag.id", "w.age_group_id")
        .leftJoin("weight_class as wc", "wc.id", "w.weight_class_id")
        .joinRaw(`cross join lateral (select exists (
          select 1 from draw as d where d.participant_team_id = t.id
        ) as drawed) as placement`), drawCandidateQueryFields, query);
      const [count, rows] = await Promise.all([
        base.clone().count({ total: "*" }).first(),
        applyListOrder(base.clone(), drawCandidateQueryFields, query).select("t.id", "t.events_id as event_id", "t.weight_id", "t.contingent_id",
          "ct.name as contingent", "w.gender", "w.category_id", "w.age_group_id", "w.weight_class_id",
          "members.participants", "eligibility.valid", "placement.drawed")
          .select(db.raw("to_jsonb(c) as category_info"), db.raw(groupWeight))
          .orderBy("t.id").limit(query.limit).offset(query.offset),
      ]);
      return { total: Number(count?.total ?? 0), items: rows.map(row => ({
        ...row, weight: weightModelSchema.parse(row.weight),
      })) };
    },
    /** Load the generated matches and their original teams within the anchor's scope. */
    async getBracket(id) {
      const scope = await db("draw as d").join("match_schedule as m", "m.id", "d.match_schedule_id")
        .where({ "d.id": id, "d.draw_type": "match" }).whereNotNull("m.bracket_number")
        .first<GroupScope>("d.events_id", "d.weight_id", "d.pool", "d.draw_type");
      if (!scope) return undefined;
      const { draw_type, ...matchScope } = scope;
      const matches = db("match_schedule").where({ ...matchScope, schedule_type: draw_type })
        .whereNotNull("bracket_number");
      const [group, rows, teams] = await Promise.all([
        groupRows(db, undefined, scope).where("g.id", id).first(),
        matches.clone().select("id", "bracket_number", "qualification", "red_corner", "blue_corner",
          "next_match_schedule_id", "next_corner", "winner", "status", "schedule_number").orderBy("bracket_number"),
        drawTeamQuery(db).join("contingent as ct", "ct.id", "t.contingent_id")
          .whereIn("t.id", db("draw").where(scope)
            .whereIn("match_schedule_id", matches.clone().select("id")).select("participant_team_id"))
          .select("t.id", "members.participants", "ct.name as contingent").orderBy("t.id"),
      ]);
      return group && { ...groupRow(group), event_id: scope.events_id, matches: rows, teams };
    },
  };
}
