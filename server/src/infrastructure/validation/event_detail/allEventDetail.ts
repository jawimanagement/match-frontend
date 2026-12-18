import { weightSelectionSchema } from "../weight/weightSelection";
import z from "zod";
export const allEventDetailResponseSchema = z.object({
    id: z.string(),
    kategori: z.string(),
    kategori_id: z.string(),
    weight: weightSelectionSchema,
    golongan: z.string(),
    gender: z.string(),
    kelas: z.string().nullable(),
});
export type AllEventDetailResponse = z.infer<typeof allEventDetailResponseSchema>;
