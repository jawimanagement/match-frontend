import type { CategoryModel, WeightModel } from "@musthida/scoring-entities";

// Legacy event_detail is the admin representation of a weight. It lacks the
// external IDs and weight bounds needed to claim the full canonical model.
export interface WeightSelection {
    id: WeightModel["id"];
    category_info: Pick<CategoryModel, "id" | "name"> & { code: CategoryModel["code"] | null };
}

// Existing databases have no kategori.code column. Translate their known names
// at the boundary; canonical weight payloads carry code directly.
export function legacyCategoryCode(name: string): CategoryModel["code"] | null {
    const value = name.toLowerCase().trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
    if (/^tanding(?: pemasalan)?$/.test(value)) return "tanding";
    if (/^ganda(?: pemasalan)?$/.test(value)) return "ganda";
    if (/^(?:solo|solo kreatif)(?: pemasalan)?$/.test(value)) return "solo_kreatif";
    if (/^regu(?: pemasalan)?$/.test(value)) return "regu";
    if (/^(?:jurus )?baku(?: berkelompok| berpasangan| perorangan)?$/.test(value)) return "jurus_baku";
    if (/^tunggal(?: tangan kosong| bersenjata| full pemasalan| pemasalan)?$/.test(value)) return "tunggal";
    return null;
}
export function withWeight<Row extends { id: string; kategori: string; kategori_id: string }>(row: Row): Row & { weight: WeightSelection } {
    return { ...row, weight: { id: row.id, category_info: { id: row.kategori_id, name: row.kategori, code: legacyCategoryCode(row.kategori) } } };
}
