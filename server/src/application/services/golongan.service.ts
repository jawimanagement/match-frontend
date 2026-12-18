import type { GolonganRepository } from "../ports/golongan.repository";
export function createGolonganService(repository: GolonganRepository): GolonganRepository {
    return {
        all() { return repository.all(); },
    };
}
export type GolonganService = ReturnType<typeof createGolonganService>;
