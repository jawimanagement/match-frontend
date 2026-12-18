import type { SaveScheduleParams } from "../../application/contracts/schedule";
export interface SaveScheduleData {
  partai: string | number;
  arena: number;
  cualification: number;
  date: string;
  pool: number;
  sesi: number;
  kategori_id: string;
  event_id: string;
  golongan_id: string;
  gender_id: string;
  kelas_id: string | null;
  red_corner: string | null;
  blue_corner: string | null;
  red_bye: null | string | number;
  blue_bye: null | string | number;
  id: null | string;
  schedule_type: number;
  created_by: string | null;
  updated_by: string | null;
  updated_at: Date;
  status: number;
  inc: number;
}
export function buildScheduleRecord(
  params: SaveScheduleParams,
  type: 1 | 2,
  now: Date,
): SaveScheduleData {
  // Preserve the existing pool-to-session mapping rather than changing scheduling behavior.
  return {
    partai: params.partai,
    arena: params.arena,
    cualification: params.cualification,
    date: params.date,
    pool: params.pool,
    sesi: params.pool,
    kategori_id: params.kategoriId,
    event_id: params.eventId,
    golongan_id: params.golonganId,
    gender_id: params.genderId,
    kelas_id: params?.kelasId ?? null,
    red_corner: null,
    blue_corner: null,
    red_bye: null,
    blue_bye: null,
    id: params?.id || null,
    schedule_type: type,
    created_by: null,
    updated_by: null,
    updated_at: now,
    status: 0,
    inc: 0,
  };
}
