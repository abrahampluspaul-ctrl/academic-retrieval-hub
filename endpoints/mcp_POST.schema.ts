import { z } from "zod";

export const schema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
  method: z.string().max(100),
  params: z.record(z.string(), z.unknown()).optional(),
}).strict();

export type InputType = z.infer<typeof schema>;
export type OutputType = Record<string, unknown>;
