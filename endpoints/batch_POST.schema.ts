import { z } from "zod";
export const schema = z.object({ identifiers: z.array(z.string().trim().min(3).max(250)).min(1).max(500) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { batchId: string; submitted: number; unique: number; resolved: number; failed: number };
    5