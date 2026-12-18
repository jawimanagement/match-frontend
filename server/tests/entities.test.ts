import assert from "node:assert/strict";
import { test } from "node:test";
import { athletesModelSchema, eventsModelSchema as sharedEvents, categoryModelSchema as sharedKategori, contingentModelSchema as sharedKontingen, participantModelSchema as sharedPeserta } from "@musthida/scoring-entities";
import { eventsModelSchema } from "../src/infrastructure/validation/event/EventsModel";
import { categoryModelSchema } from "../src/infrastructure/validation/category/CategoryModel";
import { contingentModelSchema } from "../src/infrastructure/validation/contingent/ContingentModel";
import { participantModelSchema } from "../src/infrastructure/validation/participant/ParticipantModel";
import { validateEvent, validateContingent, validateParticipant } from "../src/domain/entityValidation";
import { createEventsService } from "../src/application/services/events.service";
import { createEventKontingenService } from "../src/application/services/eventKontingen.service";
import { createEventPesertaService } from "../src/application/services/eventPeserta.service";
import type { EventsRepository } from "../src/application/ports/events.repository";
import type { EventKontingenRepository } from "../src/application/ports/eventKontingen.repository";
import type { EventPesertaRepository } from "../src/application/ports/eventPeserta.repository";

const event = { id: "legacy-event-uuid", name: "Championship", arena: "2", date: ["2026-11-05", "2026-11-06"], certificatePrefix: "CERT" };
const kontingen = { eventId: event.id, name: "Club", status: 1 };
const peserta = { eventId: event.id, name: "Athlete", status: 1, genderId: "male", kategoriId: "combat", golonganId: "adult", kontingenId: "club" };

test("full entity validators are the package exports, including IDs and category codes", () => {
    assert.equal(eventsModelSchema, sharedEvents);
    assert.equal(categoryModelSchema, sharedKategori);
    assert.equal(contingentModelSchema, sharedKontingen);
    assert.equal(participantModelSchema, sharedPeserta);
    assert.equal(eventsModelSchema.safeParse({ ...event, external_id: "remote", arena: 2 }).success, false);
    assert.equal(categoryModelSchema.safeParse({ id: "A".repeat(26), external_id: "remote", name: "Combat", code: "tanding", min_athlete: 1, max_athlete: 1 }).success, true);
});

test("legacy adapters validate shared fields without requiring invented normalized data", () => {
    assert.doesNotThrow(() => validateEvent(event));
    assert.doesNotThrow(() => validateContingent(kontingen));
    assert.doesNotThrow(() => validateParticipant(peserta));
    for (const name of ["", "A", "A".repeat(301)]) {
        assert.equal(athletesModelSchema.shape.name.safeParse(name).success, false);
        assert.throws(() => validateEvent({ ...event, name }));
        assert.throws(() => validateContingent({ ...kontingen, name }));
        assert.throws(() => validateParticipant({ ...peserta, name }));
    }
    for (const arena of ["", "0", "-1", "not-a-number"]) assert.throws(() => validateEvent({ ...event, arena }));
});

// A write-only spy deliberately fails if validation tries to access persistence.
function spy<T>(method: string) {
    const calls: unknown[][] = [];
    const repository = new Proxy({}, { get(_target, key) {
        if (key !== method) throw new Error(`Unexpected repository method ${String(key)}`);
        return async (...args: unknown[]) => { calls.push(args); };
    } }) as T;
    return { repository, calls };
}

test("services reject invalid shared fields before persistence and retain legacy extras", async () => {
    const actor = { id: "legacy-user-uuid" };
    const events = spy<EventsRepository>("update");
    const contingents = spy<EventKontingenRepository>("save");
    const participants = spy<EventPesertaRepository>("save");
    const eventService = createEventsService(events.repository);
    const kontingenService = createEventKontingenService(contingents.repository);
    const pesertaService = createEventPesertaService(participants.repository);
    await assert.rejects(eventService.update({ ...event, arena: "0" }, actor));
    await assert.rejects(kontingenService.save({ ...kontingen, name: "A" }, actor));
    await assert.rejects(pesertaService.save({ ...peserta, name: "A" }, actor));
    assert.deepEqual([events.calls, contingents.calls, participants.calls], [[], [], []]);
    await eventService.update(event, actor);
    await kontingenService.save(kontingen, actor);
    await pesertaService.save(peserta, actor);
    assert.deepEqual(events.calls, [[event, actor]]);
    assert.deepEqual(contingents.calls, [[kontingen, actor]]);
    assert.deepEqual(participants.calls, [[peserta, actor]]);
});
