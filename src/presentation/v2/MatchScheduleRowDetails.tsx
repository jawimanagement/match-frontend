import { listMatchScheduleSchema } from "@musthida/scoring-entities";
import { Descriptions } from "antd";
import type { Row } from "@/application/v2/contracts";
import { display, fieldLabel } from "./resources";

const fields = [
  "date",
  "session",
  // "schedule_type",
  "round",
  "bracket_number",
  "blue_corner",
  "red_corner",
  "winner",
  // "next_match_schedule_id",
  "next_corner",
] as const;
type Field = (typeof fields)[number];
type TeamField = "red_corner_info" | "blue_corner_info" | "winner_info";
const teamFields: Partial<Record<Field, TeamField>> = {
  red_corner: "red_corner_info",
  blue_corner: "blue_corner_info",
  winner: "winner_info",
};

/** Format a hydrated corner or winner with the participant names and contingent. */
function teamLabel(value: unknown, key: TeamField) {
  const result = listMatchScheduleSchema.shape[key].safeParse(value);
  if (!result.success || !result.data) return undefined;
  const { contingent, participants } = result.data;
  return [...participants.map(({ name }) => name), contingent].join(" · ");
}

/** Show schedule and bracket fields already returned with the table row. */
export default function MatchScheduleRowDetails({ row }: { row: Row }) {
  return (
    <Descriptions
      size="small"
      column={{ xs: 1, sm: 1, lg: 1 }}
      items={fields.map((key) => {
        const teamField = teamFields[key];
        const label = teamField
          ? teamLabel(row[teamField], teamField)
          : undefined;
        return {
          key,
          label: fieldLabel(key),
          children: label ?? display(row[key], key),
        };
      })}
    />
  );
}
