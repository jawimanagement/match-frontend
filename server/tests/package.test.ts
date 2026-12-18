import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { participantModelSchema, participantTeamModelSchema, participantTeamInfoSchema, infoParticipantResponseSchema, drawModelSchema } from "@musthida/scoring-entities";
import { participantTeamModelSchema as validationTeam, participantTeamInfoSchema as validationTeamInfo } from "../src/infrastructure/validation/participant_team/ParticipantTeamModel";

const appRoot = path.resolve(__dirname, "../..");
const frontendRoot = path.resolve(appRoot, "..");

for (const root of [appRoot, frontendRoot]) {
    test(`installed package loads without an entry-point repair: ${root}`, async () => {
        const requireFromApp = createRequire(path.join(root, "package.json"));
        const manifest = requireFromApp("./node_modules/@musthida/scoring-entities/package.json");
        const lockfile = requireFromApp("./package-lock.json");
        assert.equal(manifest.version, lockfile.packages["node_modules/@musthida/scoring-entities"].version);
        assert.equal(manifest.exports["."].require, "./dist/index.js");
        assert.equal(manifest.exports["."].import, "./dist/index.mjs");
        assert.equal(typeof requireFromApp("@musthida/scoring-entities").participantTeamModelSchema.parse, "function");
        const esm = await import(requireFromApp.resolve("./node_modules/@musthida/scoring-entities/dist/index.mjs"));
        assert.equal(typeof esm.participantTeamModelSchema.parse, "function");
    });
}

test("team ownership and nested responses match the installed package", () => {
    const teamId = "T".repeat(26);
    const team = { id: teamId, events_id: "E".repeat(26), contingent_id: "K".repeat(26), weight_id: "W".repeat(26) };
    assert.deepEqual(participantTeamModelSchema.parse(team), team);
    const member = participantModelSchema.parse({ id: "P".repeat(26), external_id: "remote", athletes_id: "A".repeat(26), participant_team_id: teamId });
    assert.equal(member.participant_team_id, team.id);
    for (const field of ["events_id", "contingent_id", "weight_id"]) assert.equal(field in participantModelSchema.shape, false);
    assert.equal(infoParticipantResponseSchema.shape.participant_team_info, participantTeamInfoSchema);
    assert.ok(drawModelSchema.shape.events_id);
    assert.ok(drawModelSchema.shape.weight_id);
    assert.equal("participant_team_info" in drawModelSchema.shape, false);
    assert.equal(validationTeam, participantTeamModelSchema);
    assert.equal(validationTeamInfo, participantTeamInfoSchema);
});
