import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
import type { ListEventDetailResponse } from "../contracts/event-detail";
import type { AllEventDetailResponse } from "../contracts/event-detail";
export interface EventDetailRepository {
    list(params: DataTableRequest): Promise<{
        list: ListEventDetailResponse[];
        total: number;
    }>;
    editProperties(params: {
        round: number | null;
        min: string | null;
        sec: string | null;
        id: string[];
    }, actor: Actor): Promise<void>;
    all(): Promise<AllEventDetailResponse[]>;
}
