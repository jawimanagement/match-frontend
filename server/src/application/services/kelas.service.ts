import type { KelasRepository } from "../ports/kelas.repository";
export function createKelasService(repository: KelasRepository): KelasRepository {
    return {
        all() { return repository.all(); },
    };
}
export type KelasService = ReturnType<typeof createKelasService>;
