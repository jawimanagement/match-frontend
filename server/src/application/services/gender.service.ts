import type { GenderRepository } from "../ports/gender.repository";
export function createGenderService(repository: GenderRepository): GenderRepository {
    return {
        all() { return repository.all(); },
    };
}
export type GenderService = ReturnType<typeof createGenderService>;
