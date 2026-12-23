import type { Idea } from '@idea-voting/shared';
import type { Database } from '../db/database.ts';
import {
  countVisibleComments,
  countVotes,
  findValueAreas,
  type VisibleIdea,
} from '../db/ideas.ts';
import { findVotedIdeas } from '../db/votes.ts';

// A placeholder. IV-2 adds the real address.
const JIRA_ADDRESS = 'https://example.com/browse';

/**
 * Turns database rows into what the page receives. Each field is listed, so
 * adding a column to the database never sends it to the page by accident.
 */
export function presentIdeas(
  db: Database,
  ideas: VisibleIdea[],
  userId: string,
): Idea[] {
  const ids = ideas.map((idea) => idea.jiraIssueId);
  const voteCounts = countVotes(db, ids);
  const voted = findVotedIdeas(db, userId, ids);
  const valueAreas = findValueAreas(db, ids);
  const commentCounts = countVisibleComments(db, ids);
  return ideas.map((idea) => ({
    id: idea.jiraIssueId,
    boardId: idea.boardId,
    title: idea.title,
    publicSummary: idea.publicSummary,
    status: idea.status,
    createdAt: idea.createdAt.toISOString(),
    releasedAt: idea.releasedAt?.toISOString() ?? null,
    // Jira can keep an old reason after an idea is reopened, so leave it out.
    reason: idea.status === 'not-going-ahead' ? idea.reason : null,
    reach: idea.reach,
    valueAreas: valueAreas.get(idea.jiraIssueId) ?? [],
    hasVoted: voted.has(idea.jiraIssueId),
    voteCount: voteCounts.get(idea.jiraIssueId) ?? 0,
    commentCount: commentCounts.get(idea.jiraIssueId) ?? 0,
    jiraUrl: `${JIRA_ADDRESS}/${encodeURIComponent(idea.jiraKey)}`,
  }));
}
