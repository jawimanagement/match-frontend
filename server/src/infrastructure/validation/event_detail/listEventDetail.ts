import { weightSelectionSchema } from "../weight/weightSelection";
import { z } from "zod";
export const listEventDetailResponseSchema = z.object({
    id: z.string(),
    kategori: z.string(),
    kategori_id: z.string(),
    weight: weightSelectionSchema,
    golongan: z.string(),
    gender: z.string(),
    athlete_count: z.number(),
    min: z.number(),
    sec: z.number(),
    max_babak: z.number(),
});
export type ListEventDetailResponse = z.infer<typeof listEventDetailResponseSchema>;
