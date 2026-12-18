import type { SaveDrawParams } from "../contracts/lotting";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { LottingRepository } from "../ports/lotting.repository";
export function createLottingService(repository: LottingRepository): LottingRepository {
    return {
        battle: {
            list(params: DataTableRequest) { return repository.battle.list(params); },
            save(actor: Actor, params: SaveDrawParams) { return repository.battle.save(actor, params); },
            listByUndian(params: DataTableRequest) { return repository.battle.listByUndian(params); },
            remove(undian_id: string) { return repository.battle.remove(undian_id); },
        },
        pool: {
            list(params: DataTableRequest) { return repository.pool.list(params); },
            save(actor: Actor, params: SaveDrawParams) { return repository.pool.save(actor, params); },
            listByUndian(params: DataTableRequest) { return repository.pool.listByUndian(params); },
            remove(undian_id: string) { return repository.pool.remove(undian_id); },
        },
    };
}
export type LottingService = ReturnType<typeof createLottingService>;
