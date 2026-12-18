import { validateContingent } from "../../domain/entityValidation";
import type { Actor } from "../contracts/actor";
import type { SaveContingentParams } from "../../domain/entities";
import type { DataTableRequest } from "../contracts/datatable";
import type { EventKontingenRepository } from "../ports/eventKontingen.repository";
export function createEventKontingenService(repository: EventKontingenRepository): EventKontingenRepository {
    return {
        async save(params: SaveContingentParams, actor: Actor) {
            validateContingent(params);
            return repository.save(params, actor);
        },
        list(params: DataTableRequest) { return repository.list(params); },
        remove(id: string) { return repository.remove(id); },
        getByEvent(event_id: string) { return repository.getByEvent(event_id); },
        updateStatus(id: string, actor: Actor) { return repository.updateStatus(id, actor); },
    };
}
export type EventKontingenService = ReturnType<typeof createEventKontingenService>;
