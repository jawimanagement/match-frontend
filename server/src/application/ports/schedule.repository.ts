import type { SaveScheduleParams, SetWinnerParams, EditPropertiesParams } from "../contracts/schedule";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
export interface ScheduleRepository {
    battle: {
        list(params: DataTableRequest): Promise<{
            list: unknown[];
            total: number;
        }>;
        save(params: SaveScheduleParams, actor: Actor): Promise<void>;
        setWinner(params: SetWinnerParams, actor: Actor): Promise<void>;
    };
    pool: {
        list(params: DataTableRequest): Promise<{
            list: unknown[];
            total: number;
        }>;
        save(params: SaveScheduleParams, actor: Actor): Promise<void>;
    };
    all: {
        list(params: DataTableRequest): Promise<{
            list: unknown[];
            total: number;
        }>;
        info(id: string): Promise<{
            [s: string]: unknown;
        }>;
        editProperties(params: EditPropertiesParams, actor: Actor): Promise<void>;
        moveOrdering(id: string[], actor: Actor): Promise<void>;
        remove(id: string): Promise<void>;
    };
}
