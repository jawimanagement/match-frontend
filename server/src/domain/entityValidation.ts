import { athletesModelSchema, eventsModelSchema, contingentModelSchema } from "@musthida/scoring-entities";
import type { SaveEventParams, SaveContingentParams, SaveParticipantParams } from "./entities";

const eventFields = eventsModelSchema.pick({ name: true, arena: true }).extend({
    // Existing admin forms require an arena even though the entity permits null.
    arena: eventsModelSchema.shape.arena.unwrap(),
});
const contingentFields = contingentModelSchema.pick({ name: true });
const athleteFields = athletesModelSchema.pick({ name: true });

function assertFields(result: { success: boolean; error?: { issues: readonly { message: string }[] } }): void {
    if (!result.success) throw new Error(result.error?.issues[0]?.message ?? "Invalid entity fields");
}

export function validateEvent(params: SaveEventParams): void {
    assertFields(eventFields.safeParse({ name: params.name, arena: Number(params.arena) }));
}
export function validateContingent(params: SaveContingentParams): void {
    assertFields(contingentFields.safeParse(params));
}
export function validateParticipant(params: SaveParticipantParams): void {
    assertFields(athleteFields.safeParse(params));
}
