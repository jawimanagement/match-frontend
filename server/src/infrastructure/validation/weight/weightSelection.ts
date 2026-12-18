import z from "zod";
import { categoryModelSchema, categoryCodeTypes } from "@musthida/scoring-entities";

// Current event_detail IDs are UUIDs, so only the compatible shared fields
// are validated here. Canonical WeightModel validation remains in the package.
export const weightSelectionSchema = z.object({
    id: z.string(),
    category_info: categoryModelSchema.pick({ id: true, name: true, code: true }).extend({
        id: z.string(),
        code: categoryCodeTypes.nullable(),
    }),
});
