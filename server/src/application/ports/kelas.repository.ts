import type { WeightClassOption } from "../../domain/entities";
export interface KelasRepository {
    all(): Promise<WeightClassOption[]>;
}
