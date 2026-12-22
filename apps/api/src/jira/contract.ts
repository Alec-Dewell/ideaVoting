import { describe, expect, it } from 'vitest';
import {
  jiraIdeaSchema,
  JiraIdeaNotFoundError,
  type JiraClient,
} from './client.ts';

/** What the tests need to know about the Jira they are run against. */
export interface JiraTestSetup {
  client: JiraClient;
  projectKey: string;
  /** Every small change idea on the board. */
  smallChangeIds: string[];
  /** An ID that Jira does not have. */
  missingId: string;
  countInsights: (commentId: string) => Promise<number>;
}

/**
 * Tests that any Jira must pass, fake or real. If both pass, the rest of the
 * app can trust either one.
 */
export function describeJiraClient(name: string, setUp: () => JiraTestSetup) {
  describe(`${name} keeps the promises of the Jira interface`, () => {
    it('lists every small change idea on the board and no others', async () => {
      const { client, projectKey, smallChangeIds } = setUp();
      const ideas = await client.listSmallChangeIdeas(projectKey);
      expect(ideas.map((idea) => idea.issueId).sort()).toEqual(
        [...smallChangeIds].sort(),
      );
    });

    it('gives out only the approved fields', async () => {
      const { client, projectKey, smallChangeIds } = setUp();
      const listed = await client.listSmallChangeIdeas(projectKey);
      const single = await client.getIdea(smallChangeIds[0] ?? '');
      for (const idea of [...listed, single]) {
        // The schema is strict, so any extra field makes this throw.
        expect(() => jiraIdeaSchema.parse(idea)).not.toThrow();
      }
    });

    it('answers null for an idea that does not exist', async () => {
      const { client, missingId } = setUp();
      expect(await client.getIdea(missingId)).toBeNull();
    });

    it('keeps one insight when the same comment is sent twice', async () => {
      const { client, smallChangeIds, countInsights } = setUp();
      const issueId = smallChangeIds[0] ?? '';
      const insight = { commentId: crypto.randomUUID(), text: 'Useful' };
      const first = await client.addInsight(issueId, insight);
      const second = await client.addInsight(issueId, insight);
      expect(second).toEqual(first);
      expect(await countInsights(insight.commentId)).toBe(1);
    });

    it('refuses an insight for an idea that does not exist', async () => {
      const { client, missingId } = setUp();
      await expect(
        client.addInsight(missingId, { commentId: 'c1', text: 'Useful' }),
      ).rejects.toThrow(JiraIdeaNotFoundError);
    });
  });
}
