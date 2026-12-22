import { valueAreaSchema } from '@idea-voting/shared';
import { z } from 'zod';

/**
 * The only fields about an idea that may leave Jira. The description is left
 * out on purpose, because it can contain names and other private details.
 */
export const jiraIdeaSchema = z.strictObject({
  issueId: z.string().min(1),
  key: z.string().min(1),
  projectKey: z.string().min(1),
  title: z.string().min(1),
  publicSummary: z.string().nullable(),
  statusId: z.string().min(1),
  reason: z.string().nullable(),
  createdAt: z.date(),
  releasedAt: z.date().nullable(),
  openToVoting: z.boolean(),
  reach: z.number().int().min(1).max(5).nullable(),
  valueAreas: z.array(valueAreaSchema),
});
export type JiraIdea = z.infer<typeof jiraIdeaSchema>;

export interface NewInsight {
  /** The app's own ID for the comment. Sending it twice leaves one insight. */
  commentId: string;
  text: string;
}

/**
 * Everything the app can ask of Jira. The rest of the app depends on this
 * list and not on Jira itself, so the fake can be swapped for the real one.
 */
export interface JiraClient {
  /** Every small change idea on a board. Throws rather than return part of the list. */
  listSmallChangeIdeas(projectKey: string): Promise<JiraIdea[]>;
  /** One idea, or null if it no longer exists. */
  getIdea(issueId: string): Promise<JiraIdea | null>;
  /** Adds a comment to an idea as an insight. */
  addInsight(
    issueId: string,
    insight: NewInsight,
  ): Promise<{ insightId: string }>;
}

/** Jira did not answer. It may still have saved what was sent, so try again. */
export class JiraUnavailableError extends Error {
  override name = 'JiraUnavailableError';
}

/** The idea is not in Jira, so trying again will not help. */
export class JiraIdeaNotFoundError extends Error {
  override name = 'JiraIdeaNotFoundError';
}
