export type { SaveScheduleParams } from "../../domain/entities";
export interface SetWinnerParams {
    id: string;
    corner: 0 | 1 | 2;
    winBy: number;
}
export interface EditPropertiesParams {
    arena: number | null;
    sesi: number | null;
    date: string | null;
    id: string[];
}
