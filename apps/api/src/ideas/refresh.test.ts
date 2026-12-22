import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDatabase, type Database } from '../db/database.ts';
import { listVisibleIdeas } from '../db/ideas.ts';
import { comments, ideaValueAreas, votes } from '../db/schema.ts';
import { seedIfEmpty } from '../db/seed.ts';
import { createFakeJira, type FakeJira } from '../jira/fake.ts';
import { createRefresher, type Refresher } from './refresh.ts';

let db: Database;
let jira: FakeJira;
let refresher: Refresher;
const logError = vi.spyOn(console, 'error');
const logWarning = vi.spyOn(console, 'warn');

beforeEach(() => {
  db = openDatabase(':memory:');
  seedIfEmpty(db);
  jira = createFakeJira();
  refresher = createRefresher(db, jira);
  logError.mockReset();
  logWarning.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  db.close();
});

const shown = (boardId = 'front-office') =>
  listVisibleIdeas(db, boardId).map((idea) => idea.jiraIssueId);
const votesFor = (id: string) =>
  db.select().from(votes).where(eq(votes.jiraIssueId, id)).all().length;

/** Changes an idea in the fake Jira, as a PM would in the real one. */
function editInJira(id: string, change: object) {
  const idea = jira.ideas.get(id);
  if (!idea) throw new Error(`The fake Jira has no idea ${id}.`);
  Object.assign(idea, change);
}

describe('refresh', () => {
  it('copies each board, with Reach and value areas', async () => {
    expect(await refresher.refresh()).toBe(true);
    // Not 1005 or 1016 (flag off) or 1011 (too old).
    expect(shown()).toEqual(
      expect.arrayContaining(['1001', '1002', '1003', '1004', '1006', '1007']),
    );
    expect(shown()).toHaveLength(11);
    expect(shown('operations')).toHaveLength(3);
    const first = listVisibleIdeas(db, 'front-office').find(
      (idea) => idea.jiraIssueId === '1001',
    );
    expect(first).toMatchObject({ reach: 4, status: 'open-for-votes' });
    const areas = db
      .select()
      .from(ideaValueAreas)
      .where(eq(ideaValueAreas.jiraIssueId, '1001'))
      .all();
    expect(areas).toHaveLength(2);
  });

  it('drops an idea that loses its flag, and keeps its votes', async () => {
    await refresher.refresh();
    const before = votesFor('1001');
    editInJira('1001', { smallChange: false });
    await refresher.refresh();
    expect(shown()).not.toContain('1001');
    expect(votesFor('1001')).toBe(before);
    expect(before).toBeGreaterThan(0);
  });

  it('drops a deleted idea, and keeps its votes and comments', async () => {
    await refresher.refresh();
    db.insert(comments)
      .values({
        id: 'c1',
        userId: 'sam-staff',
        jiraIssueId: '1001',
        text: 'Useful',
        createdAt: new Date(),
        state: 'visible',
        sendingState: 'pending',
      })
      .run();
    const before = votesFor('1001');
    jira.ideas.delete('1001');
    await refresher.refresh();
    expect(shown()).not.toContain('1001');
    expect(votesFor('1001')).toBe(before);
    expect(db.select().from(comments).all()).toHaveLength(1);
  });

  it('follows an idea that moves to another board', async () => {
    await refresher.refresh();
    editInJira('1001', { projectKey: 'OPS', key: 'OPS-9', statusId: '20001' });
    await refresher.refresh();
    expect(shown()).not.toContain('1001');
    expect(shown('operations')).toContain('1001');
  });

  it('brings a parked idea back with its votes when it is reopened', async () => {
    await refresher.refresh();
    const before = votesFor('1012');
    expect(before).toBeGreaterThan(0);
    editInJira('1012', { statusId: '12995' });
    await refresher.refresh();
    const idea = listVisibleIdeas(db, 'front-office').find(
      ({ jiraIssueId }) => jiraIssueId === '1012',
    );
    expect(idea?.status).toBe('open-for-votes');
    expect(votesFor('1012')).toBe(before);
  });

  it('hides an unknown status and logs a warning', async () => {
    editInJira('1001', { statusId: '99999' });
    await refresher.refresh();
    expect(shown()).not.toContain('1001');
    expect(logWarning).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('FRONT-1 is hidden'),
    );
  });

  it('keeps the last good copy when Jira fails', async () => {
    await refresher.refresh();
    const before = shown();
    jira.behaviour.failing = true;
    expect(await refresher.refresh()).toBe(false);
    expect(shown()).toEqual(before);
    expect(logError).toHaveBeenCalled();
  });

  it('keeps the last good copy when one idea cannot be read', async () => {
    await refresher.refresh();
    const before = shown();
    editInJira('1002', { reach: 9 });
    jira.ideas.delete('1001');
    expect(await refresher.refresh()).toBe(false);
    expect(shown()).toEqual(before);
  });

  it('still refreshes the other boards when one fails', async () => {
    await refresher.refresh();
    editInJira('1002', { reach: 9 });
    editInJira('2001', { title: 'A new title' });
    expect(await refresher.refresh()).toBe(false);
    const titles = listVisibleIdeas(db, 'operations').map((i) => i.title);
    expect(titles).toContain('A new title');
  });

  it('runs one refresh at a time', async () => {
    const list = vi.spyOn(jira, 'listSmallChangeIdeas');
    await Promise.all([refresher.refresh(), refresher.refresh()]);
    expect(list).toHaveBeenCalledTimes(2); // Once for each board.
  });

  it('refreshes at the start and then on a timer until stopped', async () => {
    vi.useFakeTimers();
    const list = vi.spyOn(jira, 'listSmallChangeIdeas');
    const stop = refresher.start(5);
    await vi.advanceTimersByTimeAsync(0);
    expect(list).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(list).toHaveBeenCalledTimes(4);
    stop();
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(list).toHaveBeenCalledTimes(4);
  });
});
