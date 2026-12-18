import type { DataTableRequest } from "../contracts/datatable";
import type { MvpRepository } from "../ports/mvp.repository";
export function createMvpService(repository: MvpRepository): MvpRepository {
    return {
        list(params: DataTableRequest) { return repository.list(params); },
    };
}
export type MvpService = ReturnType<typeof createMvpService>;
