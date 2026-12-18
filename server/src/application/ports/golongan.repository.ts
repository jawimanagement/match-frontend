import type { AgeGroupOption } from "../../domain/entities";
export interface GolonganRepository {
    all(): Promise<AgeGroupOption[]>;
}
