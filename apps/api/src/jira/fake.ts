import { setTimeout as wait } from 'node:timers/promises';
import {
  jiraIdeaSchema,
  JiraIdeaNotFoundError,
  JiraUnavailableError,
  type JiraClient,
  type JiraIdea,
} from './client.ts';
import { buildFakeIdeas, type StoredIdea } from './fake-ideas.ts';

interface StoredInsight {
  insightId: string;
  issueId: string;
  commentId: string;
  text: string;
}

export interface FakeJira extends JiraClient {
  /** Change these to make the fake misbehave. */
  behaviour: {
    /** Every request fails. */
    failing: boolean;
    /** How long each request takes, in milliseconds. */
    delayMs: number;
    /** Save the next insight, then fail as if the reply never arrived. */
    loseNextReply: boolean;
  };
  /** What the fake holds. Change it to act as a PM editing Jira. */
  ideas: Map<string, StoredIdea>;
  insights: StoredInsight[];
}

/** Copies only the approved fields, so nothing private can slip through. */
function approvedFields(stored: StoredIdea): JiraIdea {
  const { smallChange, description, ...approved } = stored;
  void smallChange;
  void description;
  return jiraIdeaSchema.parse(approved);
}

/** A stand-in for Jira that keeps everything in memory. */
export function createFakeJira(
  startingIdeas: StoredIdea[] = buildFakeIdeas(new Date()),
): FakeJira {
  const behaviour = { failing: false, delayMs: 0, loseNextReply: false };
  const ideas = new Map(startingIdeas.map((idea) => [idea.issueId, idea]));
  const insights: StoredInsight[] = [];

  async function answer() {
    if (behaviour.delayMs > 0) await wait(behaviour.delayMs);
    if (behaviour.failing) {
      throw new JiraUnavailableError('The fake Jira is set to fail.');
    }
  }

  return {
    behaviour,
    ideas,
    insights,

    async listSmallChangeIdeas(projectKey) {
      await answer();
      return [...ideas.values()]
        .filter((idea) => idea.projectKey === projectKey && idea.smallChange)
        .map(approvedFields);
    },

    async getIdea(issueId) {
      await answer();
      const stored = ideas.get(issueId);
      return stored ? approvedFields(stored) : null;
    },

    async addInsight(issueId, { commentId, text }) {
      await answer();
      if (!ideas.has(issueId)) {
        throw new JiraIdeaNotFoundError(`Idea ${issueId} is not in Jira.`);
      }
      let insight = insights.find((saved) => saved.commentId === commentId);
      if (!insight) {
        insight = {
          insightId: `insight-${insights.length + 1}`,
          issueId,
          commentId,
          text,
        };
        insights.push(insight);
      }
      if (behaviour.loseNextReply) {
        behaviour.loseNextReply = false;
        throw new JiraUnavailableError('The reply was lost.');
      }
      return { insightId: insight.insightId };
    },
  };
}
