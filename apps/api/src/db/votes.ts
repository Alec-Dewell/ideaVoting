import { and, eq } from 'drizzle-orm';
import type { Database } from './database.ts';
import { voteHistory, votes } from './schema.ts';

interface VoteChange {
  userId: string;
  jiraIssueId: string;
  now?: Date;
}

/**
 * Adds a vote and its history row together: either both are saved or neither.
 * If the person has already voted, nothing changes.
 */
export function addVote(
  db: Database,
  { userId, jiraIssueId, now = new Date() }: VoteChange,
) {
  db.transaction((tx) => {
    const { changes } = tx
      .insert(votes)
      .values({ userId, jiraIssueId, votedAt: now })
      .onConflictDoNothing()
      .run();
    if (changes === 0) return;
    tx.insert(voteHistory)
      .values({ userId, jiraIssueId, action: 'added', createdAt: now })
      .run();
  });
}

/** Removes a vote and records that. If there is no vote, nothing changes. */
export function removeVote(
  db: Database,
  { userId, jiraIssueId, now = new Date() }: VoteChange,
) {
  db.transaction((tx) => {
    const { changes } = tx
      .delete(votes)
      .where(and(eq(votes.userId, userId), eq(votes.jiraIssueId, jiraIssueId)))
      .run();
    if (changes === 0) return;
    tx.insert(voteHistory)
      .values({ userId, jiraIssueId, action: 'removed', createdAt: now })
      .run();
  });
}
