import type { SaveDrawParams } from "../contracts/lotting";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
export interface LottingRepository {
    battle: {
        list(params: DataTableRequest): Promise<{
            list: unknown;
            total: number;
        }>;
        save(actor: Actor, params: SaveDrawParams): Promise<void>;
        listByUndian(params: DataTableRequest): Promise<{
            list: unknown[];
            total: number;
        }>;
        remove(undian_id: string): Promise<void>;
    };
    pool: {
        list(params: DataTableRequest): Promise<{
            list: unknown;
            total: number;
        }>;
        save(actor: Actor, params: SaveDrawParams): Promise<void>;
        listByUndian(params: DataTableRequest): Promise<{
            list: unknown[];
            total: number;
        }>;
        remove(undian_id: string): Promise<void>;
    };
}
