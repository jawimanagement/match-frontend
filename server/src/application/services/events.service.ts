import { validateEvent } from "../../domain/entityValidation";
import type { EditEventParams, ImportEventDataParams } from "../contracts/events";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { EventsRepository } from "../ports/events.repository";
export function createEventsService(repository: EventsRepository): EventsRepository {
    return {
        all() { return repository.all(); },
        list(params: DataTableRequest) { return repository.list(params); },
        info(id: string) { return repository.info(id); },
        async update(params: EditEventParams, actor: Actor) {
            validateEvent(params);
            return repository.update(params, actor);
        },
        resetData(id: string) { return repository.resetData(id); },
        importData(params: ImportEventDataParams, actor: Actor) { return repository.importData(params, actor); },
    };
}
export type EventsService = ReturnType<typeof createEventsService>;
