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

/** Says which made-up person is using the app, until IV-3 adds sign-in. */
export const DEMO_USER_HEADER = 'X-Demo-User';

export const demoUserSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  role: roleSchema,
});
export const demoUsersSchema = z.array(demoUserSchema);
export type DemoUser = z.infer<typeof demoUserSchema>;

export const boardSchema = z.object({ id: z.string(), name: z.string() });
export type Board = z.infer<typeof boardSchema>;

export const currentUserSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  role: roleSchema,
  boards: z.array(boardSchema),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;

export const IDEA_STATUSES = [
  'open-for-votes',
  'in-progress',
  'released',
  'not-going-ahead',
] as const;
export const ideaStatusSchema = z.enum(IDEA_STATUSES);
export type IdeaStatus = z.infer<typeof ideaStatusSchema>;

export const refreshResultSchema = z.object({ refreshedAt: z.iso.datetime() });
export type RefreshResult = z.infer<typeof refreshResultSchema>;

/** The board people see first, if they have access to it. */
export const DEFAULT_BOARD_ID = 'front-office';

export const ideaSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  title: z.string(),
  publicSummary: z.string().nullable(),
  status: ideaStatusSchema,
  createdAt: z.iso.datetime(),
  releasedAt: z.iso.datetime().nullable(),
  /** Why it is not going ahead. Null for any other status. */
  reason: z.string().nullable(),
  /** How many people it affects, from 1 to 5. */
  reach: z.number().int().min(1).max(5).nullable(),
  valueAreas: z.array(valueAreaSchema),
  /** Whether the person asking has voted for this idea. */
  hasVoted: z.boolean(),
  voteCount: z.number().int().nonnegative(),
  commentCount: z.number().int().nonnegative(),
  jiraUrl: z.url({ protocol: /^https$/ }),
});
export const ideasSchema = z.array(ideaSchema);
export type Idea = z.infer<typeof ideaSchema>;

/** Who voted. Sent to PMs and admins only. */
export const votersSchema = z.array(
  z.object({
    userId: z.string(),
    displayName: z.string(),
    votedAt: z.iso.datetime(),
  }),
);
export type Voters = z.infer<typeof votersSchema>;
