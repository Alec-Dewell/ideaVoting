import { count, eq } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Database } from './database.ts';
import {
  boardAccess,
  boards,
  comments,
  ideas,
  ideaValueAreas,
  users,
  voteHistory,
  votes,
} from './schema.ts';
import { seedIfEmpty } from './seed.ts';
import { addVote, removeVote } from './votes.ts';

const now = new Date('2026-01-15T10:00:00Z');
const vote = { userId: 'sam-staff', jiraIssueId: '1002', now };
const idea = {
  jiraIssueId: '1002',
  jiraKey: 'FRONT-2',
  boardId: 'front-office',
  title: 'An idea',
  statusId: '12995',
  createdAt: now,
  lastRefreshedAt: now,
  openToVoting: true,
};

let db: Database;
beforeEach(() => {
  // Built from the migrations alone, so these tests also prove they work.
  db = openDatabase(':memory:');
  seedIfEmpty(db);
});
afterEach(() => {
  db.close();
});

const countRows = (table: SQLiteTable) =>
  db.select({ rows: count() }).from(table).get()?.rows;
const votesFor = (id: string) =>
  db.select().from(votes).where(eq(votes.jiraIssueId, id)).all();
const historyFor = (id: string) =>
  db
    .select()
    .from(voteHistory)
    .where(eq(voteHistory.jiraIssueId, id))
    .orderBy(voteHistory.id)
    .all();

describe('starting data', () => {
  it('is added once only', () => {
    const count = countRows(users);
    seedIfEmpty(db);
    expect(countRows(users)).toBe(count);
    expect(countRows(boards)).toBe(2);
    expect(countRows(boardAccess)).toBeGreaterThan(0);
  });
});

describe('votes', () => {
  it('cannot be saved twice, even if the code tries to', () => {
    const row = { userId: 'sam-staff', jiraIssueId: '1002', votedAt: now };
    db.insert(votes).values(row).run();
    expect(() => db.insert(votes).values(row).run()).toThrow();
  });

  it('leave one vote and three history rows after add, remove, add', () => {
    addVote(db, vote);
    removeVote(db, vote);
    addVote(db, vote);
    expect(votesFor('1002')).toHaveLength(1);
    expect(historyFor('1002')).toMatchObject([
      { userId: 'sam-staff', action: 'added', createdAt: now },
      { userId: 'sam-staff', action: 'removed', createdAt: now },
      { userId: 'sam-staff', action: 'added', createdAt: now },
    ]);
  });

  it('add no history when nothing changes', () => {
    removeVote(db, vote);
    addVote(db, vote);
    addVote(db, vote);
    expect(historyFor('1002')).toHaveLength(1);
  });

  it('are not saved if their history row cannot be', () => {
    db.run('drop table vote_history');
    expect(() => addVote(db, vote)).toThrow();
    expect(votesFor('1002')).toHaveLength(0);
  });

  it('still count when the person is no longer active', () => {
    addVote(db, vote);
    db.update(users)
      .set({ isActive: false })
      .where(eq(users.id, 'sam-staff'))
      .run();
    expect(votesFor('1002')).toHaveLength(1);
  });
});

describe('the copy of ideas', () => {
  it('can be deleted and rebuilt without losing votes or comments', () => {
    db.insert(ideas).values(idea).run();
    db.insert(ideaValueAreas)
      .values({ jiraIssueId: '1002', valueArea: 'Risk Reduction' })
      .run();
    addVote(db, vote);
    db.insert(comments)
      .values({
        id: 'c1',
        userId: 'sam-staff',
        jiraIssueId: '1002',
        text: 'Useful',
        createdAt: now,
        state: 'visible',
        sendingState: 'pending',
      })
      .run();

    db.delete(ideas).run();
    expect(countRows(ideaValueAreas)).toBe(0);
    // The idea comes back with a new key, as if it had moved project.
    db.insert(ideas)
      .values({ ...idea, jiraKey: 'OPS-9' })
      .run();

    expect(votesFor('1002')).toHaveLength(1);
    expect(historyFor('1002')).toHaveLength(1);
    expect(countRows(comments)).toBe(1);
  });

  it('refuses a Reach outside 1 to 5', () => {
    expect(() =>
      db
        .insert(ideas)
        .values({ ...idea, reach: 6 })
        .run(),
    ).toThrow();
  });
});
