import { describe, expect, it } from 'vitest';
import { JiraUnavailableError } from './client.ts';
import { describeJiraClient } from './contract.ts';
import { FRONT_OFFICE_STATUS } from './fake-ideas.ts';
import { createFakeJira } from './fake.ts';
import { createJiraClient } from './index.ts';

describeJiraClient('The fake Jira', () => {
  const client = createFakeJira();
  return {
    client,
    projectKey: 'FRONT',
    // Not 1013 or 1014, which are not small changes.
    smallChangeIds: [...Array(12).keys(), 14, 15].map((i) => String(1001 + i)),
    missingId: 'missing',
    countInsights: (commentId) =>
      Promise.resolve(
        client.insights.filter((saved) => saved.commentId === commentId).length,
      ),
  };
});

describe('the fake Jira', () => {
  it('has a front office idea in every status', () => {
    const used = [...createFakeJira().ideas.values()].map((i) => i.statusId);
    expect(used).toEqual(
      expect.arrayContaining(Object.values(FRONT_OFFICE_STATUS)),
    );
  });

  it('fails clearly instead of returning part of a list', async () => {
    const jira = createFakeJira();
    jira.behaviour.failing = true;
    await expect(jira.listSmallChangeIdeas('FRONT')).rejects.toThrow(
      JiraUnavailableError,
    );
  });

  it('can respond slowly', async () => {
    const jira = createFakeJira();
    jira.behaviour.delayMs = 50;
    const start = performance.now();
    await jira.getIdea('1001');
    expect(performance.now() - start).toBeGreaterThanOrEqual(45);
  });

  it('keeps one insight when the first reply is lost', async () => {
    const jira = createFakeJira();
    const insight = { commentId: 'c1', text: 'Useful' };
    jira.behaviour.loseNextReply = true;
    await expect(jira.addInsight('1001', insight)).rejects.toThrow(
      JiraUnavailableError,
    );
    await jira.addInsight('1001', insight);
    expect(jira.insights).toHaveLength(1);
  });
});

describe('createJiraClient', () => {
  it('refuses the real Jira until it has been built', () => {
    expect(() => createJiraClient('real')).toThrow('has not been built yet');
  });
});
