import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { Knex } from "knex";
import { ApiError } from "../src/domain/v2/contracts";
import { planSchedule, type ScheduleMatch } from "../src/domain/v2/generate-schedule";
import { planBracket, type BracketEntry } from "../src/domain/v2/draw-bracket";
import { resources, resourceByTable, writeInput, safeUserSchema } from "../src/shared/v2/resources";
import { databaseError } from "../src/shared/v2/errors";
import { parseQuery } from "../src/presentation/http/v2/query";
import { buildOpenApi } from "../src/presentation/http/v2/openapi";
import { drawGroupBody, scheduleAssignmentBody } from "../src/shared/v2/competition-schemas";
import { MemorySessionCache } from "../src/infrastructure/v2/session-cache";
import { AuditWriter, redact } from "../src/infrastructure/v2/audit";

const id = "A".repeat(26);
test("v2 registry covers all 21 package entities and omits server-owned write fields", () => {
    assert.equal(resources.length, 21);
    for (const def of resources) {
        assert.equal("id" in writeInput(def).shape, false);
        assert.equal("id" in writeInput(def, true).shape, true);
        for (const field of ["created_at", "created_by", "updated_at", "updated_by", "increment", "participant_team_info", "verified_by"]) assert.equal(field in def.input.shape, false, `${def.table}.${field}`);
    }
    assert.equal(resourceByTable.get("logs")!.system, true);
    assert.equal(resourceByTable.get("user_login")!.system, true);
    assert.equal(resourceByTable.get("users")!.managed, true);
    assert.equal("password" in safeUserSchema.shape, false);
});

test("bounded v2 query parsing rejects SQL identifiers, secrets, invalid filters and oversized pages", () => {
    const events = resourceByTable.get("events")!;
    assert.deepEqual(parseQuery({}, events), { limit: 25, offset: 0, columns: [{ column: "id", sortDir: "asc", searchable: false }], search: { column: "", value: "" }, filter: undefined });
    assert.equal(parseQuery({ limit: "100", filters: JSON.stringify([{ column: "arena", operator: "in", value: [1, 2] }]) }, events).filter?.length, 1);
    for (const input of [{ sort: "id; DROP TABLE users" }, { limit: "1001" }, { limit: "0" }, { offset: "-1" }, { sortDir: "sideways" }, { filters: JSON.stringify([{ column: "name", operator: "RAW", value: "1=1" }]) }, { filters: JSON.stringify([{ column: "name", operator: "in", value: "x" }]) }]) assert.throws(() => parseQuery(input, events), ApiError);
    assert.throws(() => parseQuery({ sort: "password" }, resourceByTable.get("users")!), ApiError);
    assert.equal(parseQuery({ search: "Athlete", searchColumn: "name", sort: "name" }, resourceByTable.get("participant")!).search.column, "name");
    const request = { limit: 10, offset: 1, search: { column: "", value: "Open" }, columns: [
        { column: "arena", sortDir: "desc", searchable: false },
        { column: "name", sortDir: "asc", searchable: true },
    ], filter: [{ column: "arena", operator: "in", value: [1, 2] }] };
    assert.deepEqual(parseQuery({ datatable: JSON.stringify(request) }, events), request);
    const invalid = { ...request, columns: [{ column: "arena", sortDir: "asc", searchable: true }] };
    assert.throws(() => parseQuery({ datatable: JSON.stringify(invalid) }, events), ApiError);
});

test("session cache supports immediate revocation, expiry, and fail-closed startup", () => {
    const cache = new MemorySessionCache(); assert.equal(cache.ready, false);
    cache.replace([{ id, value: { user_id: "user", expires_at: Date.now() + 10000, identity: "profile" } }]);
    assert.equal(cache.ready, true); assert.equal(cache.get(id)?.user_id, "user");
    cache.removeUser("user"); assert.equal(cache.get(id), undefined);
    cache.put(id, { user_id: "user", expires_at: 0, identity: "profile" }); assert.equal(cache.get(id), undefined);
    assert.equal(cache.size(), 0);
});

test("Swagger describes every resource, exact match routes, and protected system entity exceptions", () => {
    const spec = buildOpenApi();
    const paths = spec.paths as Record<string, Record<string, unknown>>;
    assert.equal(Object.values(paths).reduce((count, item) => count + Object.keys(item).length, 0), 168);
    assert.ok(paths["/match/schedule"].post); assert.ok(paths["/match/schedule"].put); assert.ok(paths["/match/delete/{id}"].delete); assert.ok(paths["/match/list"].get);
    assert.equal(paths["/logs"].post, undefined); assert.equal(paths["/sessions"].post, undefined);
    assert.equal(paths["/public/users"], undefined);
    assert.equal(spec.tags[1].name, "Draw and scheduling");
    assert.ok(paths["/log/service"].get);
    assert.ok(paths["/log/service/control"].put);
    assert.ok(paths["/draw/list"].get);
    assert.ok(paths["/draw/group/{id}"].get);
    assert.ok(paths["/draw/participant-team/list"].get);
    assert.ok(paths["/draw/weight/list/{id}"].get);
    for (const [operation, schema] of [
        [paths["/draw/group/{id}"].post, drawGroupBody],
        [paths["/match/schedule/{id}/assignment"].put, scheduleAssignmentBody],
    ] as const) {
        const workflow = operation as {
            tags: string[];
            security: Record<string, unknown>[];
            requestBody: { content: { "application/json": { example: unknown } } };
        };
        assert.deepEqual(workflow.tags, ["Draw and scheduling"]);
        assert.deepEqual(workflow.security, [{ accessCookie: [], csrfHeader: [] }]);
        assert.equal(schema.safeParse(workflow.requestBody.content["application/json"].example).success, true);
    }
    assert.equal(spec.openapi, "3.1.0");
});

test("a bye advances while a corner waiting for a feeder stays pending", () => {
    const entries: BracketEntry[] = [
        { bracket_number: 1, teams: [{ participant_team_id: "a", draw_number: 0, corner: "red" }, { participant_team_id: "b", draw_number: 1, corner: "blue" }], next_bracket_number: 3, next_corner: "blue" },
        { bracket_number: 2, teams: [{ participant_team_id: "c", draw_number: 2, corner: "red" }], next_bracket_number: 3, next_corner: "red" },
        { bracket_number: 3, teams: [], next_bracket_number: null, next_corner: null },
    ];
    const { matches, byeAdvancements } = planBracket(entries);
    assert.deepEqual(matches.map(({ bracket_number }) => bracket_number), [1, 2]);
    assert.deepEqual(matches[1].corners, { red: "c", blue: null });
    assert.deepEqual(matches[1].teams, [{ participant_team_id: "c", draw_number: 2, corner: "red" }]);
    assert.deepEqual(byeAdvancements, [{ bracket_number: 2, participant_team_id: "c", next_bracket_number: 2 }]);
    const pairedByes = planBracket([{ ...entries[0], teams: [entries[0].teams[0]] }, entries[1], entries[2]]);
    assert.deepEqual(pairedByes.matches.map(({ bracket_number, corners }) => [bracket_number, corners]), [
        [1, { red: "c", blue: "a" }],
    ]);
    assert.throws(() => planBracket([entries[0], { ...entries[1], next_corner: "blue" }, entries[2]]), { code: "INVALID_BRACKET" });
    assert.throws(() => planBracket([entries[0], { ...entries[1], next_bracket_number: 2 }, entries[2]]), { code: "INVALID_BRACKET" });
});

test("PostgreSQL relationship errors are conflicts without leaking SQL or credentials", () => {
    for (const code of ["23503", "23001", "23505", "54000", "42704"]) assert.equal(databaseError({ code, message: "sensitive SQL" }).status, 409);
    assert.equal(databaseError({ code: "54000", message: "sensitive SQL" }).code, "SYNC_TRANSACTION_TOO_LARGE");
    assert.equal(databaseError({ code: "42704", message: "sensitive SQL" }).code, "SYNC_OWNER_NOT_ASSIGNED");
    assert.equal(databaseError({ code: "ECONNREFUSED", message: "sensitive password" }).message.includes("password"), false);
});

test("failed audit writes fall back durably with credentials removed", async t => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "v2-audit-")); t.after(() => rm(dir, { recursive: true, force: true }));
    const file = path.join(dir, "events.jsonl");
    const offline = (() => { throw new Error("database unavailable"); }) as unknown as Knex;
    const audit = new AuditWriter(offline, file);
    await audit.failure("users", id, "create", { password: "secret", nested: { refresh_token: "secret", username: "user" } }, { actor_id: null, request_id: "request" }, "STORAGE_UNAVAILABLE");
    const content = await readFile(file, "utf8"); assert.equal(content.includes("secret"), false);
    const row = JSON.parse(content); assert.equal(row.status, "failed"); assert.equal(row.data.payload.nested.username, "user");
    assert.equal((await stat(file)).mode & 0o777, 0o600);
    assert.deepEqual(redact({ cookie: "hidden", value: 1 }), { cookie: "[REDACTED]", value: 1 });
});

test("schedule planner assigns the longest pool first and keeps arena numbering lanes", () => {
    const short: ScheduleMatch[] = [
        { id: "single", group_id: "short", bracket_number: 1, qualification: "final", next_match_schedule_id: null },
    ];
    const long: ScheduleMatch[] = [
        { id: "semi", group_id: "long", bracket_number: 1, qualification: "semi", next_match_schedule_id: "final" },
        { id: "final", group_id: "long", bracket_number: 2, qualification: "final", next_match_schedule_id: null },
    ];
    const common = { group_ids: ["short", "long"], numbering: "restart" as const, seed: 123 };
    const range = planSchedule({ ...common, mode: "range", first_arena: 1, last_arena: 3 }, 3, [{ matches: short, teamCount: 2 }, { matches: long, teamCount: 3 }], 1);
    assert.deepEqual(range.matches.map(({ id, arena, schedule_number }) => [id, arena, schedule_number]), [
        ["semi", 1, 1], ["single", 2, 2], ["final", 1, 4],
    ]);

});

test("manual scheduling uses other matches on the arena to give feeder winners time to rest", () => {
    const pool = (group_id: string, id: string, next: string | null): ScheduleMatch =>
        ({ group_id, id, bracket_number: next ? 1 : 2, qualification: "round", next_match_schedule_id: next });
    const groups = [
        [pool("a", "feeder", "destination"), pool("a", "destination", null)],
        [pool("b", "other-one", null)],
        [pool("c", "other-two", null)],
    ];
    const input = {
        mode: "manual", group_ids: ["a", "b", "c"], numbering: "continue", seed: 1, arenas: [4],
        assignments: ["a", "b", "c"].map(group_id => ({ group_id, arena: 4 })),
    } as const;
    const result = planSchedule({ ...input, group_ids: [...input.group_ids], arenas: [...input.arenas] }, 4, groups.map(matches => ({ matches, teamCount: matches.length + 1 })), 12);
    assert.deepEqual(result.matches.map(({ id, arena, schedule_number }) => [id, arena, schedule_number]), [
        ["feeder", 4, 12], ["other-one", 4, 13], ["other-two", 4, 14], ["destination", 4, 15],
    ]);
    assert.deepEqual(result.warnings, []);
});

test("randomized schedules complete each global round, ordered by team count, with continuous numbering and arena rotation", () => {
    const labels = ["final", "semifinal", "quarterfinal", "preliminary", "preliminary"];
    const group = (group_id: string, teamCount: number, rounds: number) => ({
        teamCount,
        matches: Array.from({ length: rounds }, (_, i) => ({
            id: group_id + i, group_id, bracket_number: i + 1, qualification: labels[rounds - i - 1],
            next_match_schedule_id: i + 1 < rounds ? group_id + (i + 1) : null,
        })),
    });
    const groups = [group("small", 7, 3), group("middle", 9, 4), group("big", 18, 5)];
    const input = { group_ids: ["small", "middle", "big"], mode: "random", numbering: "continue", seed: 123 } as const;
    const request = { ...input, group_ids: [...input.group_ids] };
    const result = planSchedule(request, 1, groups, 21);
    assert.deepEqual(result.matches.map(({ id }) => id), [
        "big0", "middle0", "big1", "small0", "middle1", "big2",
        "small1", "middle2", "big3", "small2", "middle3", "big4",
    ]);
    assert.match(result.warnings[0], /Rest break required before schedule #23/);
    const parallel = planSchedule(request, 5, groups, 21);
    const arenas = parallel.matches.slice(0, 5).map(({ arena }) => arena);
    assert.equal(new Set(arenas).size, 5);
    assert.match(parallel.warnings[0], /Rest break required before schedule #23/);
    parallel.matches.forEach(({ arena, schedule_number }, i) => {
        assert.equal(arena, arenas[i % arenas.length]);
        assert.equal(schedule_number, 21 + i);
    });
    assert.deepEqual(planSchedule(request, 1, groups, 21), result);
});
