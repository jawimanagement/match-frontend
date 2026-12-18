import type { KategoriRepository } from "../ports/kategori.repository";
export function createKategoriService(repository: KategoriRepository): KategoriRepository {
    return {
        all() { return repository.all(); },
    };
}
export type KategoriService = ReturnType<typeof createKategoriService>;
