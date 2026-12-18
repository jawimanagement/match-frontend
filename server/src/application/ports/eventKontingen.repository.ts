import type { ContingentOption, SaveContingentParams } from "../../domain/entities";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
export interface EventKontingenRepository {
    save(params: SaveContingentParams, actor: Actor): Promise<void>;
    list(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
    }>;
    remove(id: string): Promise<void>;
    getByEvent(event_id: string): Promise<ContingentOption[]>;
    updateStatus(id: string, actor: Actor): Promise<void>;
}
