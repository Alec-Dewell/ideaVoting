import { z } from 'zod';

// The API sends this shape and the web page checks it. Keeping it in one place
// means TypeScript reports an error if the two sides disagree.
export const healthSchema = z.object({ status: z.literal('ok') });
export type Health = z.infer<typeof healthSchema>;

export const errorSchema = z.object({
  error: z.string(),
  details: z.array(z.string()).optional(),
});
export type ApiError = z.infer<typeof errorSchema>;
