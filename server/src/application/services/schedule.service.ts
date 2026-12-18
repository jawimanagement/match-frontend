import type { SaveScheduleParams, SetWinnerParams, EditPropertiesParams } from "../contracts/schedule";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { ScheduleRepository } from "../ports/schedule.repository";
export function createScheduleService(repository: ScheduleRepository): ScheduleRepository {
    return {
        battle: {
            list(params: DataTableRequest) { return repository.battle.list(params); },
            save(params: SaveScheduleParams, actor: Actor) { return repository.battle.save(params, actor); },
            setWinner(params: SetWinnerParams, actor: Actor) { return repository.battle.setWinner(params, actor); },
        },
        pool: {
            list(params: DataTableRequest) { return repository.pool.list(params); },
            save(params: SaveScheduleParams, actor: Actor) { return repository.pool.save(params, actor); },
        },
        all: {
            list(params: DataTableRequest) { return repository.all.list(params); },
            info(id: string) { return repository.all.info(id); },
            editProperties(params: EditPropertiesParams, actor: Actor) { return repository.all.editProperties(params, actor); },
            moveOrdering(id: string[], actor: Actor) { return repository.all.moveOrdering(id, actor); },
            remove(id: string) { return repository.all.remove(id); },
        },
    };
}
export type ScheduleService = ReturnType<typeof createScheduleService>;
