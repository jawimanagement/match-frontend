import type { CategoryOption } from "../../domain/entities";
export interface KategoriRepository {
    all(): Promise<CategoryOption[]>;
}
