import type { IdeaStatus, ValueArea } from '@idea-voting/shared';
import { and, count, desc, eq, inArray, or } from 'drizzle-orm';
import { visibleStatus } from '../ideas/status.ts';
import type { JiraIdea } from '../jira/client.ts';
import type { Database } from './database.ts';
import { boards, comments, ideas, ideaValueAreas, votes } from './schema.ts';

export type VisibleIdea = typeof ideas.$inferSelect & { status: IdeaStatus };

/**
 * Swaps a board's copy of ideas for a new list in one step: people see the old
 * list or the new one, never a mix. Votes and comments are not touched.
 */
export function replaceBoardIdeas(
  db: Database,
  boardId: string,
  latest: JiraIdea[],
  now: Date,
) {
  const ids = latest.map((idea) => idea.issueId);
  db.transaction((tx) => {
    // Matching on the ID as well covers an idea that moved from another board.
    tx.delete(ideas)
      .where(or(eq(ideas.boardId, boardId), inArray(ideas.jiraIssueId, ids)))
      .run();
    for (const idea of latest) {
      tx.insert(ideas)
        .values({
          jiraIssueId: idea.issueId,
          jiraKey: idea.key,
          boardId,
          title: idea.title,
          publicSummary: idea.publicSummary,
          statusId: idea.statusId,
          reason: idea.reason,
          createdAt: idea.createdAt,
          lastRefreshedAt: now,
          openToVoting: idea.openToVoting,
          reach: idea.reach,
          releasedAt: idea.releasedAt,
        })
        .run();
      for (const valueArea of idea.valueAreas) {
        tx.insert(ideaValueAreas)
          .values({ jiraIssueId: idea.issueId, valueArea })
          .run();
      }
    }
  });
}

export const listBoards = (db: Database) => db.select().from(boards).all();

function withStatus(
  idea: typeof ideas.$inferSelect,
  now: Date,
): VisibleIdea | null {
  const status = visibleStatus(idea, now);
  return status && { ...idea, status };
}

/** The ideas on a board that people are allowed to see now, newest first. */
export function listVisibleIdeas(
  db: Database,
  boardId: string,
  now = new Date(),
): VisibleIdea[] {
  return db
    .select()
    .from(ideas)
    .where(eq(ideas.boardId, boardId))
    .orderBy(desc(ideas.createdAt), ideas.jiraIssueId)
    .all()
    .flatMap((idea) => withStatus(idea, now) ?? []);
}

/** One idea, or null if it does not exist or people should not see it now. */
export function findVisibleIdea(
  db: Database,
  id: string,
  now = new Date(),
): VisibleIdea | null {
  const idea = db.select().from(ideas).where(eq(ideas.jiraIssueId, id)).get();
  return idea ? withStatus(idea, now) : null;
}

/** Vote totals by idea ID. An idea with no votes is left out. */
export function countVotes(db: Database, ids: string[]) {
  const rows = db
    .select({ id: votes.jiraIssueId, total: count() })
    .from(votes)
    .where(inArray(votes.jiraIssueId, ids))
    .groupBy(votes.jiraIssueId)
    .all();
  return new Map(rows.map((row) => [row.id, row.total]));
}

/** Comment totals by idea ID, without archived or deleted comments. */
export function countVisibleComments(db: Database, ids: string[]) {
  const rows = db
    .select({ id: comments.jiraIssueId, total: count() })
    .from(comments)
    .where(
      and(inArray(comments.jiraIssueId, ids), eq(comments.state, 'visible')),
    )
    .groupBy(comments.jiraIssueId)
    .all();
  return new Map(rows.map((row) => [row.id, row.total]));
}

/** Value areas by idea ID. An idea with none is left out. */
export function findValueAreas(db: Database, ids: string[]) {
  const rows = db
    .select()
    .from(ideaValueAreas)
    .where(inArray(ideaValueAreas.jiraIssueId, ids))
    .orderBy(ideaValueAreas.valueArea)
    .all();
  const areas = new Map<string, ValueArea[]>();
  for (const { jiraIssueId, valueArea } of rows) {
    areas.set(jiraIssueId, [...(areas.get(jiraIssueId) ?? []), valueArea]);
  }
  return areas;
}
