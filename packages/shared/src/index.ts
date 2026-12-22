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

export const VALUE_AREAS = [
  'Future Proofing',
  'Productivity Gain',
  'Enabling Scale',
  'Revenue Generation',
  'Cost Reduction',
  'Core Metric Performance',
  'Employee Experience',
  'Candidate / Client Experience',
  'Risk Reduction',
] as const;
export const valueAreaSchema = z.enum(VALUE_AREAS);
export type ValueArea = z.infer<typeof valueAreaSchema>;

export const ROLES = ['staff', 'pm', 'admin'] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;
