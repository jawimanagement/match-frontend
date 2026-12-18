import type { DataTableRequest } from "../contracts/datatable";
export interface WinnerRepository {
    list(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
    }>;
    listMedals(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
        query: string;
    }>;
}
