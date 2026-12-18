import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { EventDetailRepository } from "../ports/eventDetail.repository";
export function createEventDetailService(repository: EventDetailRepository): EventDetailRepository {
    return {
        list(params: DataTableRequest) { return repository.list(params); },
        editProperties(params: {
            round: number | null;
            min: string | null;
            sec: string | null;
            id: string[];
        }, actor: Actor) { return repository.editProperties(params, actor); },
        all() { return repository.all(); },
    };
}
export type EventDetailService = ReturnType<typeof createEventDetailService>;
