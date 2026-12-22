import type { IdeaStatus } from '@idea-voting/shared';
import { eq, inArray, or } from 'drizzle-orm';
import { visibleStatus } from '../ideas/status.ts';
import type { JiraIdea } from '../jira/client.ts';
import type { Database } from './database.ts';
import { boards, ideas, ideaValueAreas } from './schema.ts';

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

/** The ideas on a board that people are allowed to see now. */
export function listVisibleIdeas(
  db: Database,
  boardId: string,
  now = new Date(),
): VisibleIdea[] {
  return db
    .select()
    .from(ideas)
    .where(eq(ideas.boardId, boardId))
    .all()
    .flatMap((idea) => {
      const status = visibleStatus(idea, now);
      return status ? [{ ...idea, status }] : [];
    });
}
