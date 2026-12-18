import type { Knex } from "knex";

/** Keep weightless and standalone placements visible while exposing related filters. */
export function joinDrawPlacementFilters<T extends Knex.QueryBuilder>(builder: T): T {
  builder.leftJoin("weight as qw", "qw.id", "draw.weight_id")
    .leftJoin("match_schedule as qm", "qm.id", "draw.match_schedule_id");
  return builder;
}
