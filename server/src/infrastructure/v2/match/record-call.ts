import type { Knex } from "knex";
import { ulid } from "ulid";
import { ApiError, type AuditContext } from "../../../domain/v2/contracts";
import type { AuditWriter } from "../audit";

/** Lock the match, assign the next number, and record the call for each occupied corner. */
export async function recordMatchCall(
  trx: Knex.Transaction, input: Record<string, unknown>, context: AuditContext, audit: AuditWriter,
) {
  const matchId = String(input.match_schedule_id);
  const match = await trx("match_schedule").where({ id: matchId }).forUpdate().first("red_corner", "blue_corner");
  if (!match) throw new ApiError(404, "NOT_FOUND", "Match not found.");
  const corners = [...new Set<string>([match.red_corner, match.blue_corner].filter(Boolean))];
  const preferred = input.participant_team_id;
  if (!corners.length || (preferred !== undefined && !corners.includes(String(preferred))))
    throw new ApiError(409, "INVALID_CORNER", "The match must have an assigned corner.");
  const history = await trx("match_schedule_calls").where({ match_schedule_id: matchId })
    .max({ last: "call_count" }).first();
  const callCount = Math.max(0, Number(history?.last ?? 0)) + 1;
  if (callCount > 3) throw new ApiError(409, "CALL_LIMIT", "This match already reached the three-call limit.");
  if (input.call_count !== undefined && input.call_count !== callCount)
    throw new ApiError(409, "CALL_OUT_OF_ORDER", "The call history changed. Refresh and confirm the next call.");
  const primary = preferred ?? corners[0];
  const rows = corners.map(teamId => ({
    id: teamId === primary ? String(input.id) : ulid(),
    match_schedule_id: matchId, participant_team_id: teamId, call_count: callCount,
    created_by: context.actor_id, created_at: new Date().toISOString(),
  }));
  await trx("match_schedule_calls").insert(rows);
  await audit.successMany(trx, rows.map(row => ({
    table: "match_schedule_calls", id: row.id, data: { action: "record_match_call", after: row },
  })), context);
  // Preserve the existing response shape, including the requested team for older clients.
  return rows.find(row => row.participant_team_id === primary)!;
}
