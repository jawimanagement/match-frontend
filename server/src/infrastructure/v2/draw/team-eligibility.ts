import type { Knex } from "knex";

/** Compute membership and eligibility once for both listing and confirmation. */
export function drawTeamQuery(db: Knex) {
  return db("participant_team as t")
    .join("weight as w", "w.id", "t.weight_id")
    .join("category as c", "c.id", "w.category_id")
    .joinRaw(`
      cross join lateral (
        select count(*) as total, bool_and(p.valid) as all_valid,
          string_agg(a.name, ' ' order by p.id) as names,
          coalesce(jsonb_agg(jsonb_build_object(
            'id', p.id, 'name', a.name, 'valid', p.valid
          ) order by p.id), '[]'::jsonb) as participants
        from participant as p
        join athletes as a on a.id = p.athletes_id
        where p.participant_team_id = t.id
      ) as members
      cross join lateral (
        select coalesce(members.total > 0 and members.all_valid
          and members.total between c.min_athlete and c.max_athlete, false) as valid
      ) as eligibility
    `);
}
