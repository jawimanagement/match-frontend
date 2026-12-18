import { validateParticipant } from "../../domain/entityValidation";
import type { SaveParticipantParams, GetByDetailParams } from "../contracts/eventPeserta";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { EventPesertaRepository } from "../ports/eventPeserta.repository";
export function createEventPesertaService(repository: EventPesertaRepository): EventPesertaRepository {
    return {
        list(params: DataTableRequest) { return repository.list(params); },
        info(id: string) { return repository.info(id); },
        async save(params: SaveParticipantParams, actor: Actor) {
            validateParticipant(params);
            return repository.save(params, actor);
        },
        remove(id: string) { return repository.remove(id); },
        updateGroupID(id: string, actor: Actor) { return repository.updateGroupID(id, actor); },
        getTeamMembers(id: string) { return repository.getTeamMembers(id); },
        saveTeamMembers(id: string, teamsId: string[], actor: Actor) { return repository.saveTeamMembers(id, teamsId, actor); },
        getByDetail(params: GetByDetailParams) { return repository.getByDetail(params); },
        updateStatus(id: string, actor: Actor) { return repository.updateStatus(id, actor); },
    };
}
export type EventPesertaService = ReturnType<typeof createEventPesertaService>;
