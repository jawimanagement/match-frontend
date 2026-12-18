import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { AddressInfo } from "node:net";
import type { Knex } from "knex";
import type { DrawGroupResult } from "../src/application/v2/draw/save-draw-group";
import { test } from "node:test";
import knex from "knex";
import bcrypt from "bcrypt";
import { ulid } from "ulid";
import express from "express";
import { loadEnvironment } from "../src/infrastructure/config/load-environment";
import { postgresKnexConfig } from "../src/infrastructure/config/postgres";
import { PostgresAuth } from "../src/infrastructure/v2/auth";
import { MemorySessionCache } from "../src/infrastructure/v2/session-cache";
import { AuditWriter } from "../src/infrastructure/v2/audit";
import { createEntityRepository } from "../src/infrastructure/v2/repository";
import { AuthUseCases } from "../src/application/v2/auth";
import { SaveDrawGroup } from "../src/application/v2/draw/save-draw-group";
import { AssignSchedule } from "../src/application/v2/match/assign-schedule";
import { createBulkDateSessionAssignment } from "../src/infrastructure/v2/match/bulk-date-session";
import { createFinishMatch } from "../src/infrastructure/v2/match/finish-match";
import { createStartMatch } from "../src/infrastructure/v2/match/start-match";
import { createBulkScheduleAssignment } from "../src/infrastructure/v2/match/bulk-assignment";
import { createScheduleGenerator } from "../src/infrastructure/v2/match/generate-schedule";
import { GetDrawBracket, ListDrawCandidates, ListDrawGroups, ListDrawAthletes } from "../src/application/v2/draw/list-draw";
import { createDrawListRepository } from "../src/infrastructure/v2/draw/list-draw";
import { weightDomain } from "../src/domain/v2/weight";
import { createDrawGroupTransaction } from "../src/infrastructure/v2/draw/save-draw-group";
import { createScheduleAssignmentPort } from "../src/infrastructure/v2/match/assign-schedule";
import { createV2Router } from "../src/presentation/http/v2/router";
import { getPrincipal, type V2Request } from "../src/presentation/http/v2/current-user";
import { resources, resourceByTable } from "../src/shared/v2/resources";
import type { V2Config } from "../src/shared/v2/config";
import { peerRecoveryFixture } from "./support/peer-recovery-fixture";

const live = process.env.V2_TEST_DATABASE === "1" ? test : test.skip;
interface Reply { status: number; data: Record<string, unknown>; body: Record<string, unknown>; }
interface BrowserCookie { name: string; value: string; path: string; httpOnly: boolean; }
class Browser {
    cookies = new Map<string, BrowserCookie>();
    constructor(readonly base: string) {}
    /** Match the request path and optionally restrict to cookies readable by the page. */
    private matchingCookies(path: string, readable: boolean) {
        return [...this.cookies.values()].filter(cookie =>
            (!readable || !cookie.httpOnly) &&
            (path === cookie.path || path.startsWith(cookie.path.endsWith("/") ? cookie.path : cookie.path + "/"))
        ).sort((a, b) => b.path.length - a.path.length);
    }
    readCookie(name: string, path = "/v2", readable = false) {
        return this.matchingCookies(path, readable).find(cookie => cookie.name === name)?.value;
    }
    storeCookie(cookie: BrowserCookie) {
        const key = cookie.path + ":" + cookie.name;
        if (cookie.value) this.cookies.set(key, cookie);
        else this.cookies.delete(key);
    }
    async request(method: string, route: string, body?: unknown, options: { csrf?: boolean; origin?: string } = {}): Promise<Reply> {
        const pathname = new URL(route, this.base).pathname;
        const cookieHeader = this.matchingCookies(pathname, false).map(cookie => `${cookie.name}=${cookie.value}`).join("; ");
        const headers: Record<string, string> = { Cookie: cookieHeader, "Content-Type": "application/json", Origin: options.origin ?? "http://localhost:5173" };
        const csrf = this.readCookie("v2_csrf", "/admin/v2", true);
        if (options.csrf !== false && csrf) headers["X-CSRF-Token"] = decodeURIComponent(csrf);
        const response = await fetch(this.base + route, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        for (const cookie of response.headers.getSetCookie()) {
            const [pair, ...attributes] = cookie.split(/;\s*/);
            const at = pair.indexOf("=");
            this.storeCookie({
                name: pair.slice(0, at),
                value: pair.slice(at + 1),
                path: attributes.find(attribute => attribute.toLowerCase().startsWith("path="))?.slice(5) ?? "/",
                httpOnly: attributes.some(attribute => attribute.toLowerCase() === "httponly"),
            });
        }
        const result = await response.json() as Record<string, unknown>;
        return { status: response.status, data: result.data as Record<string, unknown>, body: result };
    }
}

/** Exercise the draw, retry, assignment, and rollback paths in the disposable schema. */
async function exerciseDrawWorkflow(
    browser: Browser, db: Knex, audit: AuditWriter,
    event: string, weight: string, contingent: string,
) {
    const teamIds = Array.from({ length: 8 }, () => ulid());
    await db("participant_team").insert(teamIds.map(id => ({
        id, events_id: event, weight_id: weight, contingent_id: contingent,
    })));
    const [a, b, c, extra, invalidTeam, secondExtra, thirdExtra, fourthExtra] = teamIds;
    const memberIds = teamIds.map(() => ulid());
    await db("athletes").insert(memberIds.map((id, index) => ({
        id, national_id: `draw-${index}`, name: `Draw Candidate ${index + 1}`, gender: 1,
    })));
    await db("participant").insert(teamIds.map((id, index) => ({
        id: ulid(), external_id: `draw-${index}`, athletes_id: memberIds[index],
        participant_team_id: id, valid: id !== invalidTeam,
    })));
    const drawFilters = (pairs: Record<string, unknown>) => encodeURIComponent(JSON.stringify(
        Object.entries(pairs).map(([column, value]) => ({ column, operator: "=", value })),
    ));
    const candidates = `/v2/draw/participant-team/list?search=Draw%20Candidate&sort=name`;
    const eligible = `${candidates}&filters=${drawFilters({ event_id: event, weight_id: weight, valid: true, drawed: false })}`;
    const initialCandidates = await browser.request("GET", eligible);
    assert.equal(initialCandidates.status, 200, JSON.stringify(initialCandidates.body));
    assert.equal(initialCandidates.data.total, 7);
    assert.deepEqual((initialCandidates.data.items as { id: string }[]).map(({ id }) => id), [a, b, c, extra, secondExtra, thirdExtra, fourthExtra]);
    const request = {
        event_id: event,
        result: [
            { bracket_number: 1, teams: [
                { participant_team_id: a, draw_number: 0, corner: "blue" },
                { participant_team_id: b, draw_number: 1, corner: "red" },
            ], next_bracket_number: 3, next_corner: "blue" },
            { bracket_number: 2, teams: [
                { participant_team_id: c, draw_number: 2, corner: "red" },
            ], next_bracket_number: 3, next_corner: "red" },
            { bracket_number: 3, teams: [], next_bracket_number: null, next_corner: null },
        ],
    };
    const route = "/v2/draw/group/" + weight;
    const invalid = await browser.request("POST", route, {
        event_id: event,
        result: [{ bracket_number: 1, teams: [
            { participant_team_id: a, draw_number: 0, corner: "blue" },
            { participant_team_id: invalidTeam, draw_number: 1, corner: "red" },
        ], next_bracket_number: null, next_corner: null }],
    });
    assert.equal(invalid.status, 409);
    assert.equal(invalid.body.error, "TEAM_INELIGIBLE");
    const replies = await Promise.all([browser.request("POST", route, request), browser.request("POST", route, request)]);
    const created = replies.find(reply => reply.status === 201);
    assert.ok(created, JSON.stringify(replies.map(reply => reply.body)));
    assert.equal(replies.find(reply => reply.status === 409)?.body.error, "ALREADY_DRAWN");
    const result = created.data as unknown as DrawGroupResult;
    assert.equal(result.pool, 2);
    assert.equal(result.id.length, 26);
    const bracket = await browser.request("GET", `/v2/draw/group/${result.id}`);
    assert.equal(bracket.status, 200, JSON.stringify(bracket.body));
    assert.equal(bracket.data.event_id, event);
    assert.equal(bracket.data.weight_id, weight);
    assert.equal(bracket.data.team_count, 3);
    assert.equal((bracket.data.matches as unknown[]).length, 2);
    assert.equal((bracket.data.teams as unknown[]).length, 3);
    assert.equal((await browser.request("GET", `/v2/draw/group/${ulid()}`)).status, 404);
    const remaining = await browser.request("GET", eligible);
    assert.deepEqual((remaining.data.items as { id: string }[]).map(({ id }) => id), [extra, secondExtra, thirdExtra, fourthExtra]);
    const drawn = await browser.request("GET", `${candidates}&filters=${drawFilters({ event_id: event, drawed: true })}`);
    assert.deepEqual((drawn.data.items as { id: string }[]).map(({ id }) => id), [a, b, c]);
    const savedGroups = await browser.request("GET", `/v2/draw/list?filters=${drawFilters({ has_bracket: true, draw_type: "match" })}`);
    assert.equal(savedGroups.status, 200, JSON.stringify(savedGroups.body));
    assert.equal(savedGroups.data.total, 1);
    assert.deepEqual((savedGroups.data.items as { id: string; team_count: number; drawed: number }[])
        .map(({ id, team_count, drawed }) => [id, team_count, drawed]), [[result.id, 3, bracket.data.drawed]]);
    assert.deepEqual(result.bye_advancements, [{ bracket_number: 2, participant_team_id: c, next_bracket_number: 2 }]);
    const [opening, final] = result.matches.map(match => match.match_schedule_id);
    const finalRow = await db("match_schedule").where({ id: final }).first();
    assert.equal(finalRow.red_corner, c);
    assert.equal(finalRow.blue_corner, null);
    assert.equal(finalRow.status, "pending");
    assert.equal(finalRow.arena, null);
    assert.equal(finalRow.date, null);
    assert.equal(finalRow.session, null);
    assert.equal(finalRow.schedule_number, null);
    assert.deepEqual(result.matches.map(match => match.bracket_number), [1, 2]);
    assert.equal((await db("match_schedule").where({ events_id: event, weight_id: weight, pool: 2 })).length, 2);
    assert.equal(finalRow.bracket_number, 2);
    assert.equal((await db("match_schedule").where({ id: opening }).first()).next_match_schedule_id, final);
    const placement = await db("draw").where({ participant_team_id: c }).first();
    assert.equal(placement.match_schedule_id, final);
    assert.equal(placement.corner, "red");
    assert.equal(placement.draw_number, 2);
    assert.equal(placement.draw_type, "match");
    assert.equal(placement.events_id, event);
    assert.equal(placement.weight_id, weight);
    const groupPage = await browser.request("GET", "/v2/draw/list?sort=pool");
    assert.equal(groupPage.status, 200);
    assert.equal(groupPage.data.total, 2);
    assert.deepEqual((groupPage.data.items as { pool: number; athletes_count: number }[])
        .map(({ pool, athletes_count }) => [pool, athletes_count]), [[1, 1], [2, 3]]);
    const poolFilter = encodeURIComponent(JSON.stringify([{ column: "pool", operator: "=", value: 2 }]));
    const placements = await browser.request("GET", `/v2/draw/weight/list/${weight}?limit=2&filters=${poolFilter}`);
    assert.equal(placements.status, 200);
    assert.equal(placements.data.total, 3);
    assert.equal((placements.data.items as unknown[]).length, 2);
    const drawStatus = encodeURIComponent(JSON.stringify([{ column: "match_status", operator: "=", value: "pending" }]));
    const matchingGroups = await browser.request("GET", `/v2/draw/list?filters=${drawStatus}`);
    assert.equal(matchingGroups.status, 200);
    assert.ok((matchingGroups.data.items as { pool: number }[]).some(group => group.pool === 2));
    const finished = encodeURIComponent(JSON.stringify([{ column: "match_status", operator: "=", value: "finished" }]));
    const byePlacements = await browser.request("GET", `/v2/draw/weight/list/${weight}?filters=${finished}`);
    assert.equal(byePlacements.status, 200);
    assert.equal(byePlacements.data.total, 0);
    assert.equal((await browser.request("DELETE", "/v2/match/delete/" + final)).body.error, "BRACKET_MANAGED");
    assert.equal((await browser.request("DELETE", "/v2/draw/delete/" + placement.id)).body.error, "BRACKET_MANAGED");
    assert.equal((await db("draw").whereIn("participant_team_id", teamIds)).length, 3);
    const placementAudit = await db("logs").where({ reference_value: placement.id, status: "success" }).first();
    assert.deepEqual(placementAudit.data.payload.bye_advancements, result.bye_advancements);

    const schedule = { date: "2026-11-08", session: "morning", arena: 1, schedule_number: 1 };
    const assign = (id: string) => browser.request("PUT", "/v2/match/schedule/" + id + "/assignment", schedule);
    assert.equal((await assign(opening)).status, 200);
    assert.equal((await assign(final)).status, 409);
    assert.equal((await db("match_schedule").where({ id: opening }).first()).schedule_number, 1);

    const batchRoute = "/v2/draw/batch/" + weight;
    const brackets = [[extra, secondExtra], [thirdExtra, fourthExtra]].map(ids => [{
        bracket_number: 1,
        teams: ids.map((id, index) => ({
            participant_team_id: id, draw_number: index, corner: index ? "red" : "blue",
        })),
        next_bracket_number: null, next_corner: null,
    }]);
    const batch = { event_id: event, brackets };
    const writeAudit = audit.successMany;
    let audits = 0;
    audit.successMany = async (...args) => {
        if (++audits === 2) throw new Error("draw audit unavailable");
        await writeAudit.apply(audit, args);
    };
    try {
        const rejected = await browser.request("POST", batchRoute, batch);
        assert.equal(rejected.status, 503);
        assert.equal(await db("draw").where({ participant_team_id: extra }).first(), undefined);
        assert.equal(await db("match_schedule").where({ events_id: event, weight_id: weight, pool: 3 }).first(), undefined);
        assert.ok(await db("logs").where({ reference_value: weight, status: "failed", message: "STORAGE_UNAVAILABLE" }).first());
    } finally {
        audit.successMany = writeAudit;
    }
    const duplicate = await browser.request("POST", batchRoute, { ...batch, brackets: [brackets[0], brackets[0]] });
    assert.equal(duplicate.status, 400);
    const savedBatch = await browser.request("POST", batchRoute, batch);
    assert.equal(savedBatch.status, 201, JSON.stringify(savedBatch.body));
    const groups = savedBatch.data as unknown as DrawGroupResult[];
    assert.deepEqual(groups.map(({ pool }) => pool), [3, 4]);
    const generation = `/v2/match/schedule/generate/${event}`;
    const generationRequest = {
        group_ids: groups.map(({ id }) => id), mode: "random",
        seed: 1, numbering: "continue",
    };
    await db("events").where({ id: event }).update({ arena: null });
    const unavailable = await browser.request("POST", generation + "/preview", generationRequest);
    assert.equal(unavailable.body.error, "INVALID_ARENA");
    await db("events").where({ id: event }).update({ arena: 1 });
    const conflict = await browser.request("POST", generation + "/preview", { ...generationRequest, numbering: "restart" });
    assert.equal(conflict.status, 200);
    const bulk = `/v2/match/schedule/bulk/${event}`;
    const bulkRow = (id: string, schedule_number: number, arena = 1) => ({ id, schedule_number, arena });
    const duplicateSchedule = await browser.request("PUT", bulk, { matches: [bulkRow(final, 1)] });
    assert.equal(duplicateSchedule.body.error, "SCHEDULE_CONFLICT");
    const reverse = await browser.request("PUT", bulk, { matches: [bulkRow(opening, 2), bulkRow(final, 1)] });
    assert.equal(reverse.body.error, "INVALID_SCHEDULE_ORDER");
    const preview = await browser.request("POST", generation + "/preview", generationRequest);
    assert.equal(preview.status, 200, JSON.stringify(preview.body));
    assert.deepEqual((preview.data.matches as { schedule_number: number }[]).map(row => row.schedule_number), [2, 3]);
    const generatedIds = groups.map(group => group.matches[0].match_schedule_id);
    assert.ok((await db("match_schedule").whereIn("id", generatedIds)).every(row => row.arena === null));
    const commit = { request: generationRequest, fingerprint: preview.data.fingerprint };
    const saved = await browser.request("PUT", generation, commit);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.deepEqual(saved.data, preview.data);
    const scheduled = await db("match_schedule").whereIn("id", generatedIds).orderBy("schedule_number");
    assert.deepEqual(scheduled.map(row => [row.arena, row.schedule_number, row.date, row.session]), [[1, 2, null, null], [1, 3, null, null]]);
    assert.equal((await db("logs").whereIn("reference_value", generatedIds).where({ status: "success", operation: "update" })).length, 2);
    const dateSession = { ids: generatedIds, date: "2026-11-15", session: "evening" };
    const deniedDate = await browser.request("PUT", bulk + "/date-session", { ...dateSession, ids: [...generatedIds, ulid()] });
    assert.equal(deniedDate.status, 404);
    assert.ok((await db("match_schedule").whereIn("id", generatedIds)).every(row => row.date === null));
    const assignedDate = await browser.request("PUT", bulk + "/date-session", dateSession);
    assert.equal(assignedDate.status, 200, JSON.stringify(assignedDate.body));
    assert.equal(assignedDate.data.updated, 2);
    assert.deepEqual((await db("match_schedule").whereIn("id", generatedIds).orderBy("schedule_number"))
        .map(row => [row.arena, row.schedule_number, row.date, row.session]),
        [[1, 2, dateSession.date, dateSession.session], [1, 3, dateSession.date, dateSession.session]]);
    const duplicateNumberAcrossPools = await browser.request("PUT", bulk, {
        matches: generatedIds.map(id => bulkRow(id, 1)),
    });
    assert.equal(duplicateNumberAcrossPools.status, 200, JSON.stringify(duplicateNumberAcrossPools.body));
    const template = await db("match_schedule").where({ id: opening }).first();
    const swapIds = [ulid(), ulid()].sort();
    await db("match_schedule").insert(swapIds.map((id, index) => ({
        ...template, id, bracket_number: null, next_match_schedule_id: null, next_corner: null,
        schedule_number: 4 + index,
    })));
    const swapped = await browser.request("PUT", bulk, {
        matches: [bulkRow(swapIds[0], 5), bulkRow(swapIds[1], 4)],
    });
    assert.equal(swapped.status, 200, JSON.stringify(swapped.body));
    assert.deepEqual((await db("match_schedule").whereIn("id", swapIds).orderBy("id"))
        .map(row => row.schedule_number), [5, 4]);
    const start = (id: string, arena = 1) => browser.request("PUT", "/v2/match/start", { id, events_id: event, arena });
    assert.equal((await start(swapIds[0], 2)).status, 409);
    assert.equal((await start(swapIds[0])).status, 200);
    assert.deepEqual((await start(swapIds[1])).data.finished_ids, [swapIds[0]]);
    assert.deepEqual((await start(swapIds[0])).data.finished_ids, [swapIds[1]]);
    assert.deepEqual((await start(swapIds[0])).data.finished_ids, []);
    assert.equal(await db("match_schedule").where({ id: swapIds[0], status: "running" }).first("winner")
        .then(row => row.winner), null);
    await db("match_schedule").whereIn("id", swapIds).delete();

    const updatedBracket = await browser.request("GET", `/v2/draw/group/${groups[0].id}`);
    assert.equal(updatedBracket.data.match_count, 1);
    assert.equal(updatedBracket.data.scheduled_match_count, 1);
    assert.equal((updatedBracket.data.matches as { schedule_number: number }[])[0].schedule_number, 1);
    const replay = await browser.request("PUT", generation, { ...commit, fingerprint: "0".repeat(64) });
    assert.equal(replay.body.error, "SCHEDULE_CHANGED");

    // Finish and correct a feeder, including a downstream match already in progress.
    const finishRoute = "/v2/match/schedule/finish";
    const finish = (winner: string | null, remarks: string | null = "score", id = opening) =>
        browser.request("PUT", finishRoute, { match_schedule_id: id, winner, remarks });
    const originalOpening = await db("match_schedule").where({ id: opening }).first();
    const props = {
        ...originalOpening.properties,
        blue: { ...originalOpening.properties.blue, score: { total: 7, properties: { punch: 3 } } },
    };
    await db("match_schedule").where({ id: opening }).update({ properties: JSON.stringify(props), status: "running" });
    assert.equal((await finish(ulid())).body.error, "INVALID_WINNER");
    assert.equal((await browser.request("PUT", finishRoute, { match_schedule_id: opening, winner: a })).status, 400);
    assert.equal((await finish(a, null)).status, 400);
    assert.equal((await finish(a, "unknown")).status, 400);
    const won = await finish(a, "technique");
    assert.equal(won.status, 200, JSON.stringify(won.body));
    const winnerRow = await db("match_schedule").where({ id: opening }).first();
    assert.equal(winnerRow.status, "finished");
    assert.equal(winnerRow.winner, a);
    assert.deepEqual(winnerRow.properties.blue.winner_status, { status: "winner", remarks: "technique" });
    assert.deepEqual(winnerRow.properties.red.winner_status, { status: "loser", remarks: null });
    assert.deepEqual(winnerRow.properties.blue.score, props.blue.score);
    assert.equal((await db("match_schedule").where({ id: final }).first()).blue_corner, a);
    await db("match_schedule").where({ id: final }).update({ status: "running" });
    assert.equal((await finish(b, "disqualification")).status, 200);
    const runningNext = await db("match_schedule").where({ id: final }).first();
    assert.equal(runningNext.blue_corner, b);
    assert.equal(runningNext.red_corner, c);
    assert.equal(runningNext.status, "running");
    await db("match_schedule").where({ id: final }).update({ status: "finished" });
    assert.equal((await finish("draw", "score")).status, 200);
    const drawnRow = await db("match_schedule").where({ id: opening }).first();
    assert.equal(drawnRow.winner, null);
    for (const corner of ["red", "blue"]) {
        assert.deepEqual(drawnRow.properties[corner].winner_status, { status: "draw", remarks: null });
    }
    const clearedNext = await db("match_schedule").where({ id: final }).first();
    assert.equal(clearedNext.blue_corner, null);
    assert.equal(clearedNext.red_corner, c);
    assert.equal(clearedNext.status, "finished");
    assert.equal((await finish(null, "wmp")).status, 200);
    const noWinner = await db("match_schedule").where({ id: opening }).first();
    for (const corner of ["red", "blue"])
        assert.deepEqual(noWinner.properties[corner].winner_status, { status: "pending", remarks: null });
    assert.deepEqual(noWinner.properties.blue.score, props.blue.score);
    assert.equal((await finish(c, "surrend", final)).status, 200);
    assert.equal((await db("match_schedule").where({ id: final }).first()).winner, c);

    const successAudit = audit.success;
    let finishAudits = 0;
    audit.success = async (...args) => {
        if (++finishAudits === 2) throw new Error("finish audit unavailable");
        return successAudit.apply(audit, args);
    };
    try {
        assert.equal((await finish(a)).status, 503);
    } finally {
        audit.success = successAudit;
    }
    assert.equal((await db("match_schedule").where({ id: opening }).first()).winner, null);
    assert.equal((await db("match_schedule").where({ id: final }).first()).blue_corner, null);
    assert.ok(await db("logs").where({ reference_value: opening, status: "failed" }).first());
    const resultDetail = await browser.request("GET", "/v2/match/schedule/" + final);
    assert.equal(resultDetail.data.status, "finished");
    assert.equal(resultDetail.data.winner, c);

    await db("draw").whereIn("participant_team_id", teamIds).delete();
    await db("match_schedule").whereIn("id", [opening, final, ...groups.flatMap(group => group.matches.map(match => match.match_schedule_id))]).delete();
    await db("participant").whereIn("participant_team_id", teamIds).delete();
    await db("participant_team").whereIn("id", teamIds).delete();
    await db("athletes").whereIn("id", memberIds).delete();
}

live("v2 PostgreSQL integration: all entities, cookie sessions, audit atomicity, and offline Swagger", async t => {
    loadEnvironment();
    const schema = "v2_test_" + randomUUID().replace(/-/g, "");
    const baseDb = knex(postgresKnexConfig(process.env));
    await baseDb.raw("CREATE SCHEMA ??", [schema]);
    const config = postgresKnexConfig({ ...process.env, DB_SCHEMA: schema });
    const db = knex(config);
    t.after(async () => { await db.destroy(); await baseDb.raw("DROP SCHEMA ?? CASCADE", [schema]); await baseDb.destroy(); });
    const root = path.resolve(__dirname, "../..");
    const initial = readFileSync(path.join(root, "src/database/postgres/migrations/20261107000000_initial_entities/migration.sql"), "utf8").replaceAll('"public"', `"${schema}"`);
    await db.raw(initial);
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261107010000_v2_indexes/migration.sql"), "utf8"));
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261108000000_draw_schedule_fields/migration.sql"), "utf8"));
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261108010000_match_type_defaults/migration.sql"), "utf8"));
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261108020000_draw_group_scope/migration.sql"), "utf8"));
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261114000000_event_schedule_number_index/migration.sql"), "utf8"));
    await db.raw(readFileSync(path.join(root, "src/database/postgres/migrations/20261114010000_pool_schedule_number/migration.sql"), "utf8"));
    const role = { id: ulid(), name: "Super Admin", level: 1, description: null };
    const admin = { id: ulid(), username: "test-admin", name: "Test Admin", roles_id: role.id, password: await bcrypt.hash("test-password-1234", 10) };
    await db("roles").insert(role); await db("users").insert(admin);
    const cache = new MemorySessionCache(); const audit = new AuditWriter(db);
    const settings: V2Config = { accessSecret: "a".repeat(48), refreshSecret: "b".repeat(48), csrfSecret: "c".repeat(48), origins: ["http://localhost:5173"], secureCookies: false, accessSeconds: 900, refreshSeconds: 604800 };
    const authPort = new PostgresAuth(db, cache, settings, audit); await authPort.initialize();
    const auth = new AuthUseCases(authPort, cache);
    const drawLists = createDrawListRepository(db);
    const recovery = await peerRecoveryFixture(t);
    const router = createV2Router({
        logService: {
            peers: recovery.peers,
            activate: async () => ({ scheduled: true }), disable: async () => ({ disabled: true }), retry: async () => ({ scheduled: true }), deliveries: async () => [],
            tables: async () => [],
            database: async () => { throw new Error("Not configured"); },
            testDatabase: async () => { throw new Error("Not configured"); },
            saveDatabase: async () => { throw new Error("Not configured"); },
            status: async () => { throw new Error("Log Service not installed in scoring integration tests"); },
            setEnabled: async () => { throw new Error("Log Service not installed in scoring integration tests"); },
        },
        auth, audit, config: settings, ready: () => cache.ready,
        drawGroup: new SaveDrawGroup(createDrawGroupTransaction(db, audit)),
        assignSchedule: new AssignSchedule(createScheduleAssignmentPort(db, audit)),
        bulkAssignSchedule: createBulkScheduleAssignment(db, audit),
        startMatch: createStartMatch(db, audit),
        finishMatch: createFinishMatch(db, audit),
        assignBulkDateSession: createBulkDateSessionAssignment(db, audit),
        generateSchedule: createScheduleGenerator(db, audit),
        listDrawGroups: new ListDrawGroups(drawLists, weightDomain),
        listDrawAthletes: new ListDrawAthletes(drawLists),
        listDrawCandidates: new ListDrawCandidates(drawLists, weightDomain),
        getDrawBracket: new GetDrawBracket(drawLists, weightDomain),
        repository: (def, req) => createEntityRepository(db, def, getPrincipal(req), { actor_id: getPrincipal(req).user_info.id, request_id: (req as V2Request).requestId! }, audit, cache),
    });
    const app = express(); app.use("/v2", router); const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
    t.after(() => new Promise<void>(resolve => { server.close(() => resolve()); server.closeAllConnections(); }));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const browser = new Browser(base);
    const login = () => browser.request("POST", "/v2/auth/login", { username: admin.username, password: "test-password-1234" });
    assert.equal((await login()).status, 200);
    const csrf = browser.readCookie("v2_csrf", "/admin/v2", true);
    assert.ok(csrf, "the admin page can read the CSRF cookie after login");
    assert.equal(browser.readCookie("v2_csrf", "/v2/docs/", true), csrf);
    assert.equal(browser.readCookie("v2_access", "/v2/docs/", true), undefined);
    assert.equal(browser.readCookie("v2_refresh", "/v2/auth/refresh", true), undefined);
    assert.ok(browser.readCookie("v2_refresh", "/v2/auth/refresh"));
    assert.equal(browser.readCookie("v2_refresh", "/v2/events"), undefined);
    // Model an active session created before the CSRF path changed.
    browser.storeCookie({ name: "v2_csrf", value: "", path: "/", httpOnly: false });
    browser.storeCookie({ name: "v2_csrf", value: csrf, path: "/v2", httpOnly: false });
    assert.equal(browser.readCookie("v2_csrf", "/admin/v2", true), undefined);
    assert.equal((await browser.request("GET", "/v2/auth/me")).data.password, undefined);
    assert.equal(browser.readCookie("v2_csrf", "/admin/v2", true), csrf);
    assert.equal(browser.cookies.has("/v2:v2_csrf"), false);
    assert.equal((await db("user_login").first()).refresh_token.includes("."), false, "refresh tokens are hashed");
    let queries = 0; const count = () => { queries++; }; db.on("query", count);
    const baseline = queries; await browser.request("GET", "/v2/auth/me"); assert.equal(queries, baseline, "claims helper performs no SQL"); db.removeListener("query", count);
    assert.equal((await new Browser(base).request("GET", "/v2/events")).status, 401);
    assert.equal((await browser.request("POST", "/v2/events", { external_id: "x", name: "Blocked" }, { csrf: false })).status, 403);
    assert.equal((await browser.request("POST", "/v2/events", { external_id: "x", name: "Blocked" }, { origin: "http://evil.invalid" })).status, 403);
    assert.equal((await browser.request("GET", "/v2/events/list?sort=id;drop%20table%20users")).status, 400);
    assert.equal((await browser.request("GET", "/v2/events/list?limit=1001")).status, 400);
    assert.equal((await browser.request("GET", "/v2/public/users")).status, 404);

    // Exercise recovery through the real router, cookie session, CSRF guard and private HTTP adapter.
    const incomingRoot = "/v2/log/service/peers/applications";
    const incomingItem = `${incomingRoot}/${recovery.ref.origin_node_id}/${recovery.ref.group_id}`;
    for (const route of [incomingRoot, incomingItem + "/attempts"]) {
        assert.equal((await new Browser(base).request("GET", route)).status, 401);
        const response = await browser.request("GET", route);
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(JSON.stringify(response.body).includes("private"), false, "protected payload fields must be removed at every nesting level");
    }
    assert.equal((await new Browser(base).request("POST", incomingItem + "/retry", { confirmed: true })).status, 401);
    const beforeRejected = recovery.calls.length;
    assert.equal((await browser.request("POST", incomingItem + "/retry", { confirmed: true }, { csrf: false })).status, 403);
    assert.equal((await browser.request("POST", incomingItem + "/retry", { confirmed: true }, { origin: "http://evil.invalid" })).status, 403);
    for (const body of [{ confirmed: false }, { confirmed: true, force: true }, {}])
        assert.equal((await browser.request("POST", incomingItem + "/retry", body)).status, 400);
    assert.equal((await browser.request("POST", incomingItem + "/retry?force=true", { confirmed: true })).status, 400);
    assert.equal((await browser.request("GET", incomingRoot + "?after_group_id=" + recovery.ref.group_id)).status, 400);
    assert.equal((await browser.request("GET", incomingItem + "/attempts?before_claim=1&before_claim=2")).status, 400);
    assert.equal(recovery.calls.length, beforeRejected, "rejected requests must not reach the private service");
    assert.equal((await browser.request("POST", incomingItem + "/retry", { confirmed: true })).status, 200);
    assert.equal(recovery.calls.at(-1)?.actor, admin.id, "the actor must come from the verified session");
    assert.equal((await browser.request("POST", incomingItem + "/retry", { confirmed: true })).status, 409);
    const refreshedQueue = await browser.request("GET", incomingRoot);
    assert.equal((refreshedQueue.data.items as { state: string }[])[0].state, "received");
    recovery.state.offline = true;
    assert.equal((await browser.request("GET", incomingRoot)).status, 503);
    recovery.state.offline = false;
    const incomingHeaders = await fetch(base + incomingRoot, { headers: { Cookie: `v2_access=${browser.readCookie("v2_access")!}` } });
    assert.equal(incomingHeaders.headers.get("cache-control"), "no-store");
    await incomingHeaders.arrayBuffer();

    const created = new Map<string, { id: string; input: Record<string, unknown> }>();
    const create = async (table: string, input: Record<string, unknown>) => {
        const def = resourceByTable.get(table)!;
        const reply = await browser.request("POST", "/v2" + def.path, input);
        assert.equal(reply.status, 201, `${table}: ${JSON.stringify(reply.body)}`);
        assert.equal(typeof reply.data.id, "string"); assert.equal(String(reply.data.id).length, 26);
        created.set(table, { id: String(reply.data.id), input });
        return String(reply.data.id);
    };
    const event = await create("events", { external_id: "event-1", name: "Championship", arena: 1 });
    const category = await create("category", { external_id: "combat", name: "Tanding", min_athlete: 1, max_athlete: 1, code: "tanding" });
    const group = await create("age_group", { external_id: "adult", name: "Adult" });
    const weightClass = await create("weight_class", { external_id: "a", name: "Class A" });
    const weight = await create("weight", { external_id: "weight-1", category_id: category, age_group_id: group, weight_class_id: weightClass, gender: 1 });
    const contingent = await create("contingent", { external_id: "club-1", name: "Club", events_id: event });
    const athlete = await create("athletes", { national_id: "1234567890123456", name: "Athlete", gender: 1 });
    const team = await create("participant_team", { weight_id: weight, contingent_id: contingent, events_id: event });
    const member = await create("participant", { external_id: "member-1", athletes_id: athlete, participant_team_id: team });
    const match = await create("match_schedule", { events_id: event, weight_id: weight, qualification: "final", red_corner: team, blue_corner: null, date: "2026-11-07", session: "morning", winner: null, next_match_schedule_id: null });
    await create("match_schedule_calls", { match_schedule_id: match, participant_team_id: team });
    await create("scores", { match_schedule_id: match, participant_team_id: team, score_type: "punch", score: "1" });
    await create("final_score", { match_schedule_id: match, participant_team_id: team, score_type: "punch", score: "1" });
    const drawId = await create("draw", { participant_team_id: team });
    assert.equal((await db("draw").where({ id: drawId }).first()).draw_type, "match");
    assert.equal((await db("match_schedule").where({ id: match }).first()).schedule_type, "match");
    await db("match_schedule").where({ id: match }).update({
        schedule_type: "match", bracket_number: 1, schedule_number: null,
        arena: null, date: null, session: null, next_corner: "red",
    });
    await db("draw").where({ id: drawId }).update({
        draw_type: "match", draw_number: 1, corner: "red", match_schedule_id: match,
    });
    assert.equal((await db("draw").where({ id: drawId }).first()).match_schedule_id, match);
    await assert.rejects(db("draw").where({ id: drawId }).update({ draw_type: "unknown" }), { code: "22P02" });
    await db("match_schedule").where({ id: match }).update({ bracket_number: null, next_corner: null });
    await db("draw").where({ id: drawId }).update({ match_schedule_id: null });
    const verification = await create("weight_verification", { participant_team_id: team, weight_id: weight, status: "valid" });
    await create("weight_verification_calls", { weight_verification_id: verification });
    await create("winner", { events_id: event, participant_team_id: team, contingent_id: contingent, match_schedule_id: match, weight_id: weight, rank: 1 });
    const duplicateCorner = await browser.request("PUT", "/v2/match/schedule", {
        ...created.get("match_schedule")!.input, id: match, blue_corner: team,
    });
    assert.equal(duplicateCorner.status, 400);
    assert.equal(duplicateCorner.body.error, "SAME_CORNER");
    assert.equal((await db("match_schedule").where({ id: match }).first()).blue_corner, null);
    for (const [table, expectedError] of [
        ["participant_team", "EVENT_MISMATCH"],
        ["weight_verification", "WEIGHT_MISMATCH"],
        ["winner", "WEIGHT_MISMATCH"],
    ]) {
        const { id, input } = created.get(table)!;
        const field = table === "participant_team" ? "events_id" : "weight_id";
        const def = resourceByTable.get(table)!;
        const rejected = await browser.request("PUT", "/v2" + def.path, { ...input, id, [field]: ulid() });
        assert.equal(rejected.status, 409);
        assert.equal(rejected.body.error, expectedError);
    }
    const operatorRole = await create("roles", { name: "Operator", description: null, level: 9 });
    const operatorId = await create("users", { username: "operator", name: "Operator", password: "operator-password-1234", roles_id: operatorRole });
    for (const [table, row] of created) {
        const def = resourceByTable.get(table)!;
        assert.equal((await browser.request("GET", "/v2" + def.path + "/" + row.id)).status, 200, table);
        assert.equal((await browser.request("GET", "/v2" + def.listPath)).status, 200, table);
        assert.equal((await browser.request("GET", "/v2" + def.path)).status, 200, table);
        assert.equal((await browser.request("PUT", "/v2" + def.path, { ...row.input, id: row.id })).status, 200, table);
    }
    for (const table of ["logs", "user_login"]) {
        const def = resourceByTable.get(table)!;
        assert.equal((await browser.request("GET", "/v2" + def.path)).status, 200);
        assert.equal((await browser.request("POST", "/v2" + def.path, {})).status, 404);
    }
    const searched = await browser.request("GET", "/v2/participant/list?search=Athlete&searchColumn=name&sort=name");
    const division = [
        { column: "events_id", operator: "=", value: event },
        { column: "category_id", operator: "=", value: category },
        { column: "age_group_id", operator: "=", value: group },
    ];
    const filters = (column: string, value: string) => encodeURIComponent(JSON.stringify([...division, { column, operator: "=", value }]));
    const verified = await browser.request("GET", `/v2/participant/list?filters=${filters("verification_status", "valid")}`);
    assert.equal(verified.status, 200);
    assert.equal(verified.data.total, 1);
    const datatable = encodeURIComponent(JSON.stringify({
        limit: 10, offset: 0, search: { column: "", value: "Athlete" },
        columns: [
            { column: "verification_status", sortDir: "desc", searchable: false },
            { column: "name", sortDir: "asc", searchable: true },
        ],
        filter: [...division, { column: "verification_status", operator: "=", value: "valid" }],
    }));
    const sharedRequest = await browser.request("GET", `/v2/participant/list?datatable=${datatable}`);
    assert.equal(sharedRequest.status, 200);
    assert.deepEqual(sharedRequest.data, verified.data);
    const pending = await browser.request("GET", `/v2/match/list?filters=${filters("status", "pending")}`);
    assert.equal(pending.status, 200);
    assert.equal(pending.data.total, 1);
    const corner = { participant_team_id: team, contingent: "Club", participants: [{ id: member, name: "Athlete" }] };
    const [item] = pending.data.items as Record<string, unknown>[];
    assert.deepEqual(item.red_corner_info, corner);
    const initialCalls = item.calls as { count: number; created_at: number }[];
    assert.deepEqual(initialCalls.map(call => call.count), [1]);
    assert.ok(Number.isFinite(initialCalls[0].created_at));
    const blueTeam = ulid();
    await db("participant_team").insert({ id: blueTeam, events_id: event, weight_id: weight, contingent_id: contingent });
    await db("match_schedule").where({ id: match }).update({ blue_corner: blueTeam });
    const requestCall = (call_count: number) => browser.request("POST", "/v2/match/calls", {
        match_schedule_id: match, call_count,
    });
    const secondCalls = await Promise.all([requestCall(2), requestCall(2)]);
    assert.deepEqual(secondCalls.map(reply => reply.status).sort(), [201, 409]);
    assert.equal((await requestCall(3)).status, 201);
    assert.equal((await requestCall(3)).body.error, "CALL_LIMIT");
    const both = await browser.request("GET", `/v2/match/schedule/${match}`);
    const history = both.data.calls as typeof initialCalls;
    assert.deepEqual(history.map(call => call.count), [1, 2, 3]);
    assert.ok(history.every(call => Number.isFinite(call.created_at)));
    assert.deepEqual(both.data.red_corner_info, corner);
    const storedCalls = await db("match_schedule_calls").where({ match_schedule_id: match });
    assert.equal(storedCalls.length, 5);
    for (const call of history) {
        assert.equal(call.created_at, Math.min(...storedCalls
            .filter(row => row.call_count === call.count).map(row => Date.parse(row.created_at))));
    }
    await db("match_schedule_calls").where({ match_schedule_id: match }).where("call_count", ">", 1).delete();
    await db("match_schedule").where({ id: match }).update({ blue_corner: null });
    await db("participant_team").where({ id: blueTeam }).delete();
    assert.equal(item.blue_corner_info, null);
    assert.equal(item.winner_info, null);
    await db("match_schedule").where({ id: match }).update({ winner: team });
    const withWinner = await browser.request("GET", `/v2/match/schedule/${match}`);
    assert.equal(withWinner.status, 200);
    assert.deepEqual(withWinner.data.winner_info, corner);
    await db("match_schedule").where({ id: match }).update({ winner: null });

    assert.equal(searched.status, 200); assert.equal(searched.data.total, 1);
    const draw = await db("draw").first();
    assert.equal(draw.events_id, event);
    assert.equal(draw.weight_id, weight);
    assert.equal(draw.participant_team_info, undefined);
    assert.equal(draw.increment, undefined);
    const groupPage = await browser.request("GET", "/v2/draw/list?search=Tanding");
    assert.equal(groupPage.status, 200);
    assert.equal(groupPage.data.total, 1);
    assert.deepEqual(groupPage.data.items, [{
        id: drawId, weight_id: weight, category: "Tanding Male Adult Class A", pool: 1, athletes_count: 1,
        team_count: 1, match_count: 0, scheduled_match_count: 0, drawed: draw.created_at,
    }]);
    const user = await browser.request("GET", "/v2/users/" + operatorId); assert.equal(user.data.password, undefined);
    const snapshots = await db("logs").select("data"); assert.equal(JSON.stringify(snapshots).includes("operator-password-1234"), false); assert.equal(JSON.stringify(snapshots).includes(admin.password), false);
    const invalid = await browser.request("POST", "/v2/events", { external_id: "invalid", name: "A" }); assert.equal(invalid.status, 400);
    assert.ok(await db("logs").where({ status: "failed", reference_table: "events" }).first());
    const rejectingAudit = new AuditWriter(db); rejectingAudit.success = async () => { throw new Error("audit unavailable"); };
    const principal = auth.authenticate(browser.readCookie("v2_access")!);
    const matchRepo = createEntityRepository(
        db, resourceByTable.get("match_schedule")!, principal,
        { actor_id: admin.id, request_id: randomUUID() }, audit, cache,
    );
    await assert.rejects(matchRepo.update({ id: match, red_corner: 42 }), {
        status: 400, code: "INVALID_DATA",
    });
    assert.equal((await db("match_schedule").where({ id: match }).first()).red_corner, team);
    assert.ok(await db("logs").where({ reference_value: match, status: "failed", message: "INVALID_DATA" }).first());
    const rollbackId = ulid();
    await assert.rejects(createEntityRepository(db, resourceByTable.get("events")!, principal, { actor_id: admin.id, request_id: randomUUID() }, rejectingAudit, cache).save({ id: rollbackId, external_id: "rollback", name: "Must Roll Back", arena: 1 }));
    assert.equal(await db("events").where({ id: rollbackId }).first(), undefined);
    const referenced = await browser.request("DELETE", "/v2/events/delete/" + event);
    assert.equal(referenced.status, 409, "referenced entities cannot be destroyed: " + JSON.stringify(referenced.body));
    const spec = await (await fetch(base + "/v2/openapi.json")).json() as { paths: Record<string, unknown> };
    assert.ok(spec.paths["/match/schedule"]); assert.ok(spec.paths["/match/delete/{id}"]);
    const docs = await (await fetch(base + "/v2/docs/")).text(); assert.ok(docs.includes("swagger-ui-bundle.js"));
    const init = await (await fetch(base + "/v2/docs/swagger-ui-init.js")).text();
    assert.ok(init.includes('"/v2/openapi.json"'));
    assert.ok(init.includes("X-CSRF-Token"));
    const operator = new Browser(base); assert.equal((await operator.request("POST", "/v2/auth/login", { username: "operator", password: "operator-password-1234" })).status, 200);
    const beforeOperator = recovery.calls.length;
    assert.equal((await operator.request("GET", incomingRoot)).status, 403);
    assert.equal((await operator.request("GET", incomingItem + "/attempts")).status, 403);
    assert.equal((await operator.request("POST", incomingItem + "/retry", { confirmed: true })).status, 403);
    assert.equal(recovery.calls.length, beforeOperator, "non-administrator recovery requests must stop at the use-case boundary");
    assert.equal((await operator.request("GET", "/v2/logs")).status, 403);
    assert.equal((await operator.request("POST", "/v2/roles", { name: "Escalation", level: 1 })).status, 403);
    assert.equal((await browser.request("PUT", "/v2/roles", { id: operatorRole, name: "Renamed Operator", level: 9, description: null })).status, 200);
    assert.equal((await operator.request("GET", "/v2/auth/me")).status, 401, "role changes revoke active sessions");
    await exerciseDrawWorkflow(browser, db, audit, event, weight, contingent);
    for (const [table, row] of [...created].reverse()) {
        const def = resourceByTable.get(table)!;
        const deleted = await browser.request("DELETE", "/v2" + def.deletePath.replace(":id", row.id));
        assert.equal(deleted.status, 200, `${table} delete: ${JSON.stringify(deleted.body)}`);
        assert.equal((await browser.request("GET", "/v2" + def.path + "/" + row.id)).status, 404, table);
    }
    const oldCookies = new Map(browser.cookies);
    assert.equal((await browser.request("POST", "/v2/auth/refresh")).status, 200);
    const currentAccess = browser.readCookie("v2_access")!;
    const replay = new Browser(base); replay.cookies = oldCookies;
    assert.equal((await replay.request("POST", "/v2/auth/refresh")).status, 401);
    assert.throws(() => auth.authenticate(currentAccess), /revoked/);
    assert.equal((await login()).status, 200);
    const revokedToken = browser.readCookie("v2_access")!;
    const concurrentStart = performance.now();
    const probes = await Promise.all(Array.from({ length: 20 }, () => browser.request("GET", "/v2/auth/me")));
    assert.ok(probes.every(reply => reply.status === 200));
    console.log(`20 concurrent cached-auth requests completed in ${Math.round(performance.now() - concurrentStart)} ms`);
    browser.storeCookie({ name: "v2_access", value: "", path: "/v2", httpOnly: true });
    assert.equal((await browser.request("POST", "/v2/auth/logout")).status, 200);
    assert.equal(browser.readCookie("v2_csrf", "/admin/v2", true), undefined);
    assert.equal(browser.readCookie("v2_refresh", "/v2/auth/refresh"), undefined);
    assert.throws(() => auth.authenticate(revokedToken), /revoked/);
    await authPort.initialize(); assert.throws(() => auth.authenticate(revokedToken), /revoked/, "revocation survives cache reload");
    // All fixture data is isolated in the disposable schema dropped by t.after.
    console.log(`V2 integration process RSS: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MiB; cache entries: ${cache.size()}; resources: ${resources.length}`);
});
