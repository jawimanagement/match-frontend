import type { ListQueryFields } from "./list-query";

export const drawGroupQueryFields: ListQueryFields = {
  queryColumns: {
    id: "g.id",
    events_id: "g.events_id",
    weight_id: "g.weight_id",
    pool: "g.pool",
    draw_type: "g.draw_type",
    athletes_count: "g.athletes_count",
    team_count: "g.team_count",
    drawed: "g.drawed",
    has_bracket: "g.has_bracket",
    gender: "w.gender",
    category_id: "w.category_id",
    age_group_id: "w.age_group_id",
    weight_class_id: "w.weight_class_id",
    match_status: "s.status",
    category: "c.name",
    age_group: "ag.name",
    weight_class: "wc.name",
  },
  searchable: ["category", "age_group", "weight_class"],
};

export const drawCandidateQueryFields: ListQueryFields = {
  queryColumns: {
    id: "t.id",
    event_id: "t.events_id",
    weight_id: "t.weight_id",
    gender: "w.gender",
    contingent_id: "t.contingent_id",
    category_id: "w.category_id",
    age_group_id: "w.age_group_id",
    weight_class_id: "w.weight_class_id",
    valid: "eligibility.valid",
    drawed: "placement.drawed",
    name: "members.names",
    contingent: "ct.name",
  },
  searchable: ["name", "contingent"],
};
