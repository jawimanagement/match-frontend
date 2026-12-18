import type { EventOption, AdminEventInfo } from "../../domain/entities";
import type { EditEventParams, ImportEventDataParams } from "../contracts/events";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
export interface EventsRepository {
    all(): Promise<EventOption[]>;
    list(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
    }>;
    info(id: string): Promise<AdminEventInfo>;
    update(params: EditEventParams, actor: Actor): Promise<void>;
    resetData(id: string): Promise<void>;
    importData(params: ImportEventDataParams, actor: Actor): Promise<{
        rows: unknown[];
        count: number;
        contingentCount: number;
    }>;
}
