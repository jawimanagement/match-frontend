import { categoryCodeTypes, type CategoryModel } from "@musthida/scoring-entities";
import { KategoriObject } from "./kategori";

export type CategoryCode = CategoryModel["code"];
export type CategorySelection = { categoryID: string | null; categoryCode: CategoryCode | null };

// Transitional fallback for payloads from the existing scoring service.
const legacyCodes: Record<string, CategoryCode> = {};
for (const [name, id] of Object.entries(KategoriObject)) {
    legacyCodes[id] = name.startsWith("tanding") ? "tanding"
        : name.startsWith("ganda") ? "ganda"
        : name.startsWith("solo") ? "solo_kreatif"
        : name.startsWith("regu") ? "regu"
        : name.startsWith("baku") ? "jurus_baku" : "tunggal";
}
const record = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
const text = (value: unknown): string | null => typeof value === "string" && value.length > 0 ? value : null;

export function resolveCategorySelection(source: unknown, previous?: CategorySelection): CategorySelection {
    if (typeof source === "string") {
        const parsed = categoryCodeTypes.safeParse(source);
        return { categoryID: parsed.success ? null : source, categoryCode: parsed.success ? parsed.data : legacyCodes[source] ?? null };
    }
    const payload = record(source);
    const data = record(payload.data);
    const weight = record(payload.weight ?? payload.weight_info ?? data.weight ?? data.weight_info);
    const category = record(weight.category_info ?? payload.category_info ?? data.category_info ?? weight.kategori_info ?? payload.kategori_info ?? data.kategori_info);
    const id = text(category.id ?? payload.categoryID ?? payload.category_id ?? data.categoryID ?? data.category_id ?? payload.kategoriID ?? payload.kategori_id ?? data.kategoriID ?? data.kategori_id);
    const explicitCode = category.code ?? payload.categoryCode ?? data.categoryCode;
    if (explicitCode !== undefined && explicitCode !== null) {
        const parsed = categoryCodeTypes.safeParse(explicitCode);
        return { categoryID: id ?? (parsed.success && parsed.data === previous?.categoryCode ? previous.categoryID : null), categoryCode: parsed.success ? parsed.data : null };
    }
    if (!id) return previous ?? { categoryID: null, categoryCode: null };
    return { categoryID: id, categoryCode: legacyCodes[id] ?? (id === previous?.categoryID ? previous.categoryCode : null) };
}

export function resolveCategoryCode(source: unknown): CategoryCode | null {
    return resolveCategorySelection(source).categoryCode;
}
export function scoringComponent(source: unknown, previous?: CategorySelection): "tanding" | "seni" | null {
    const code = resolveCategorySelection(source, previous).categoryCode;
    return code === null ? null : code === "tanding" ? "tanding" : "seni";
}
export function jurusComponent(source: unknown): "tunggalRegu" | "gandaSolo" | null {
    const code = resolveCategoryCode(source);
    return code === "ganda" || code === "solo_kreatif" ? "gandaSolo"
        : code === "tunggal" || code === "regu" || code === "jurus_baku" ? "tunggalRegu" : null;
}
