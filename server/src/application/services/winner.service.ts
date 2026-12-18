import type { DataTableRequest } from "../contracts/datatable";
import type { WinnerRepository } from "../ports/winner.repository";
export function createWinnerService(repository: WinnerRepository): WinnerRepository {
    return {
        list(params: DataTableRequest) { return repository.list(params); },
        listMedals(params: DataTableRequest) { return repository.listMedals(params); },
    };
}
export type WinnerService = ReturnType<typeof createWinnerService>;
