import { z } from "zod";

export const schema = z.object({
  query: z.string().max(250).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { total: number; items: Array<Record<string, unknown>> };
   10