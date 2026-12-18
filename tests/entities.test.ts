import assert from "node:assert/strict";
import { test } from "node:test";
import { athletesModelSchema, eventsModelSchema, contingentModelSchema, participantModelSchema, participantTeamModelSchema } from "@musthida/scoring-entities";
import { entityRule } from "../src/presentation/validation/entityRule.ts";
import saveAthlete from "../src/presentation/validation/athleteModel.ts";
import saveKontingen from "../src/presentation/validation/contingentModel.ts";
import saveEvents from "../src/presentation/validation/eventsModel.ts";

async function validate(rules: unknown, value: unknown) {
    for (const rule of rules as { validator?: (rule: unknown, value: unknown) => Promise<void> }[]) {
        if (rule.validator) await rule.validator(rule, value);
    }
}

test("all admin name forms follow shared entity boundaries", async () => {
    for (const [rules, schema] of [[saveAthlete.name, athletesModelSchema], [saveKontingen.name, contingentModelSchema], [saveEvents.name, eventsModelSchema]] as const) {
        for (const name of ["", "A", "AB", "A".repeat(300), "A".repeat(301)]) {
            if (schema.shape.name.safeParse(name).success) await validate(rules, name);
            else await assert.rejects(validate(rules, name));
        }
    }
});

test("arena form adapts text to the shared positive arena field", async () => {
    for (const value of [1, "2", "12"]) await validate(saveEvents.arena, value);
    for (const value of ["", null, 0, "-1", "invalid"]) await assert.rejects(validate(saveEvents.arena, value));
});

test("validator surfaces shared schema messages", async () => {
    const rule = entityRule(athletesModelSchema.shape.name);
    const result = athletesModelSchema.shape.name.safeParse("A");
    assert.equal(result.success, false);
    if (!result.success) await assert.rejects(validate([rule], "A"), { message: result.error.issues[0].message });
});


test("frontend uses the 1.0.6 team ownership contract", () => {
    const teamId = "T".repeat(26);
    const team = participantTeamModelSchema.parse({ id: teamId, events_id: "E".repeat(26), weight_id: "W".repeat(26), contingent_id: "K".repeat(26) });
    const member = participantModelSchema.parse({ id: "P".repeat(26), external_id: "remote", athletes_id: "A".repeat(26), participant_team_id: teamId });
    assert.equal(member.participant_team_id, team.id);
    for (const field of ["events_id", "contingent_id", "weight_id"]) assert.equal(field in participantModelSchema.shape, false);
});
