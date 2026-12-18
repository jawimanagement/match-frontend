export function resolveWinner(corner: 0 | 1 | 2, red: string | null, blue: string | null): string | null {
    return corner === 0 ? null : corner === 1 ? red : blue;
}
/** Check whether two assigned corners identify the same entry. */
export function hasDuplicateCorners(red: string | null, blue: string | null): boolean {
    return red !== null && red === blue;
}

/** Preserve the legacy validation message for duplicate corners. */
export function assertDistinctCorners(red: string, blue: string): void {
    if (hasDuplicateCorners(red, blue))
        throw new Error("Blue and Red corner cannot be same");
}
export function assertRequiredClass(category: string, classId: string | null, combatCategories: readonly string[]): void {
    if (combatCategories.includes(category) && classId === null) {
        throw new Error("Kelas ID are required for this category");
    }
}
export function nextMatchCorner(partai: string | number, redBye: string | number | null, winner: string | null) {
    // Strict comparison is part of the existing progression behavior.
    return partai === redBye ? { red_corner: winner } : { blue_corner: winner };
}
