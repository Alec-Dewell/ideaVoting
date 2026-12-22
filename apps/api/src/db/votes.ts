import { and, eq, inArray } from 'drizzle-orm';
import type { Database } from './database.ts';
import { users, voteHistory, votes } from './schema.ts';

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

/** Which of these ideas the person has voted for. */
export function findVotedIdeas(db: Database, userId: string, ids: string[]) {
  const rows = db
    .select({ id: votes.jiraIssueId })
    .from(votes)
    .where(and(eq(votes.userId, userId), inArray(votes.jiraIssueId, ids)))
    .all();
  return new Set(rows.map((row) => row.id));
}

/** Everyone who has voted for an idea, including people who have left. */
export function listVoters(db: Database, jiraIssueId: string) {
  return db
    .select({
      userId: users.id,
      displayName: users.displayName,
      votedAt: votes.votedAt,
    })
    .from(votes)
    .innerJoin(users, eq(users.id, votes.userId))
    .where(eq(votes.jiraIssueId, jiraIssueId))
    .orderBy(users.displayName)
    .all();
}
