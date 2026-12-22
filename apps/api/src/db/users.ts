import { and, eq } from 'drizzle-orm';
import type { CurrentUser, DemoUser } from '@idea-voting/shared';
import type { Database } from './database.ts';
import { boardAccess, boards, users } from './schema.ts';

/** An active person and the boards they can see, or null if there is no match. */
export function findActiveUser(db: Database, id: string): CurrentUser | null {
  const user = db
    .select({
      id: users.id,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(and(eq(users.id, id), eq(users.isActive, true)))
    .get();
  if (!user) return null;

  const visibleBoards = db
    .select({ id: boards.id, name: boards.name })
    .from(boardAccess)
    .innerJoin(boards, eq(boards.id, boardAccess.boardId))
    .where(eq(boardAccess.userId, id))
    .orderBy(boards.name)
    .all();
  return { ...user, boards: visibleBoards };
}

export function listActiveUsers(db: Database): DemoUser[] {
  return db
    .select({
      id: users.id,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.isActive, true))
    .orderBy(users.displayName)
    .all();
}
