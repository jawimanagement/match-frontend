import type { WeightSelection } from "../../domain/weight";
export interface AllEventDetailResponse {
    id: string;
    kategori: string;
    kategori_id: string;
    weight: WeightSelection;
    golongan: string;
    gender: string;
    kelas: string | null;
}
export interface ListEventDetailResponse {
    id: string;
    kategori: string;
    kategori_id: string;
    weight: WeightSelection;
    golongan: string;
    gender: string;
    athlete_count: number;
    min: number;
    sec: number;
    max_babak: number;
}
