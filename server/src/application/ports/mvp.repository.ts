import type { DataTableRequest } from "../contracts/datatable";
export interface MvpRepository {
    list(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
    }>;
}
