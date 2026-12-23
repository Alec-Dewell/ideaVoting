import {
  currentUserSchema,
  demoUsersSchema,
  ideaSchema,
  ideasSchema,
  votersSchema,
} from '@idea-voting/shared';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './app.ts';
import { openDatabase, type Database } from './db/database.ts';
import { listVisibleIdeas } from './db/ideas.ts';
import { boardAccess, comments, ideas, voteHistory } from './db/schema.ts';
import { seedIfEmpty } from './db/seed.ts';
import { createRefresher } from './ideas/refresh.ts';
import { FRONT_OFFICE_STATUS } from './jira/fake-ideas.ts';
import { createFakeJira, type FakeJira } from './jira/fake.ts';
import { createRoutes } from './routes.ts';

let db: Database;
let jira: FakeJira;
beforeEach(() => {
  db = openDatabase(':memory:');
  seedIfEmpty(db);
  jira = createFakeJira();
});
afterEach(() => {
  vi.restoreAllMocks();
  db.close();
});

function send(
  method: 'get' | 'post' | 'put' | 'delete',
  path: string,
  userId?: string,
  userSwitcher = true,
) {
  const refresher = createRefresher(db, jira);
  const app = createApp(createRoutes({ db, refresher, userSwitcher }));
  const call = request(app)[method](path);
  return userId ? call.set('X-Demo-User', userId) : call;
}
const get = (path: string, userId?: string, userSwitcher?: boolean) =>
  send('get', path, userId, userSwitcher);

describe('who is asking', () => {
  it.each([
    ['no user', undefined],
    ['an unknown user', 'nobody'],
    ['someone who has left', 'lee-left'],
  ])('refuses a request with %s', async (_name, userId) => {
    for (const path of ['/api/me', '/api/demo-users']) {
      const response = await get(path, userId);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'You are not signed in.' });
    }
  });

  it('refuses everyone when the switcher is off', async () => {
    expect((await get('/api/me', 'sam-staff', false)).status).toBe(401);
  });

  it('answers the health check without a user', async () => {
    expect((await get('/api/health')).status).toBe(200);
  });

  it('returns the person, their role and their boards', async () => {
    const response = await get('/api/me', 'pat-pm');
    expect(currentUserSchema.parse(response.body)).toEqual({
      id: 'pat-pm',
      displayName: 'Pat Placeholder',
      role: 'pm',
      boards: [
        { id: 'front-office', name: 'Front office' },
        { id: 'operations', name: 'Operations' },
      ],
    });
  });

  it('applies a change of access to the next request', async () => {
    db.delete(boardAccess)
      .where(
        and(
          eq(boardAccess.userId, 'pat-pm'),
          eq(boardAccess.boardId, 'operations'),
        ),
      )
      .run();
    const response = await get('/api/me', 'pat-pm');
    expect(currentUserSchema.parse(response.body).boards).toHaveLength(1);
  });

  it('offers two staff, one PM and one admin to switch between', async () => {
    const response = await get('/api/demo-users', 'sam-staff');
    const roles = demoUsersSchema.parse(response.body).map((u) => u.role);
    expect(roles.sort()).toEqual(['admin', 'pm', 'staff', 'staff']);
  });
});

describe('refreshing on demand', () => {
  it.each(['pat-pm', 'alex-admin'])('works for %s', async (userId) => {
    const response = await send('post', '/api/refresh', userId);
    expect(response.status).toBe(200);
    expect(listVisibleIdeas(db, 'front-office')).not.toHaveLength(0);
  });

  it('is refused for staff', async () => {
    const response = await send('post', '/api/refresh', 'sam-staff');
    expect(response.status).toBe(403);
    expect(listVisibleIdeas(db, 'front-office')).toHaveLength(0);
  });

  it('says so when Jira is unavailable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    jira.behaviour.failing = true;
    const response = await send('post', '/api/refresh', 'pat-pm');
    expect(response.status).toBe(503);
  });
});

describe('ideas', () => {
  beforeEach(async () => {
    await createRefresher(db, jira).refresh();
  });
  const listFor = async (userId: string, boardId = 'front-office') =>
    ideasSchema.parse((await get(`/api/boards/${boardId}/ideas`, userId)).body);

  it('lists what people may see, newest first', async () => {
    const list = await listFor('sam-staff');
    expect(list).toHaveLength(11);
    const dates = list.map((idea) => idea.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('counts every vote, but only visible comments', async () => {
    for (const state of ['visible', 'archived', 'deleted'] as const) {
      db.insert(comments)
        .values({
          id: state,
          userId: 'sam-staff',
          jiraIssueId: '1001',
          text: 'Useful',
          createdAt: new Date(),
          state,
          sendingState: 'pending',
        })
        .run();
    }
    const idea = (await listFor('sam-staff')).find(({ id }) => id === '1001');
    // Three votes, including one from someone who has left.
    expect(idea).toMatchObject({ voteCount: 3, commentCount: 1 });
  });

  it('returns one idea, with no private fields', async () => {
    const response = await get('/api/ideas/1001', 'sam-staff');
    expect(ideaSchema.strict().parse(response.body)).toMatchObject({
      title: 'Remember my last search',
      status: 'open-for-votes',
      reach: 4,
      valueAreas: ['Employee Experience', 'Productivity Gain'],
      releasedAt: null,
      reason: null,
    });
  });

  it.each([
    ['a board they cannot see', '/api/boards/operations/ideas'],
    ['a board that does not exist', '/api/boards/nothing/ideas'],
    ['an idea on a board they cannot see', '/api/ideas/2001'],
    ['an idea that does not exist', '/api/ideas/nothing'],
    ['an idea a PM has not opened yet', '/api/ideas/1005'],
  ])('refuses a request for %s', async (_name, path) => {
    const response = await get(path, 'sam-staff');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Not found, or you cannot see it.',
    });
  });

  it('sends a parked idea with its reason, only while its flag is on', async () => {
    const parked = await get('/api/ideas/1012', 'sam-staff');
    expect(parked.body).toMatchObject({
      status: 'not-going-ahead',
      reason: 'It would slow the page down for people on older laptops.',
    });
    expect((await get('/api/ideas/1016', 'sam-staff')).status).toBe(404);
  });

  it('leaves out an old reason once an idea is reopened', async () => {
    db.update(ideas)
      .set({ statusId: FRONT_OFFICE_STATUS.newIdea })
      .where(eq(ideas.jiraIssueId, '1012'))
      .run();
    const response = await get('/api/ideas/1012', 'sam-staff');
    expect(response.body).toMatchObject({
      status: 'open-for-votes',
      reason: null,
    });
  });

  it('lets someone with both boards see both', async () => {
    expect(await listFor('terry-staff')).toHaveLength(11);
    expect(await listFor('terry-staff', 'operations')).toHaveLength(3);
  });

  it('shows nothing to someone with no boards', async () => {
    db.delete(boardAccess).where(eq(boardAccess.userId, 'sam-staff')).run();
    const me = await get('/api/me', 'sam-staff');
    expect(currentUserSchema.parse(me.body).boards).toEqual([]);
    const list = await get('/api/boards/front-office/ideas', 'sam-staff');
    expect(list.status).toBe(404);
  });

  it('answers an empty list when a board has no ideas', async () => {
    db.delete(ideas).run();
    expect(await listFor('sam-staff')).toEqual([]);
  });
});

describe('voting', () => {
  beforeEach(async () => {
    await createRefresher(db, jira).refresh();
  });
  const vote = (userId: string, id = '1002') =>
    send('put', `/api/ideas/${id}/vote`, userId);
  const unvote = (userId: string, id = '1002') =>
    send('delete', `/api/ideas/${id}/vote`, userId);
  const historyFor = (id: string) =>
    db
      .select({ userId: voteHistory.userId, action: voteHistory.action })
      .from(voteHistory)
      .where(eq(voteHistory.jiraIssueId, id))
      .orderBy(voteHistory.id)
      .all();

  it('adds one vote, even when sent several times at once', async () => {
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => vote('sam-staff')),
    );
    for (const { body } of answers) {
      expect(ideaSchema.parse(body)).toMatchObject({
        voteCount: 1,
        hasVoted: true,
      });
    }
    expect(historyFor('1002')).toEqual([
      { userId: 'sam-staff', action: 'added' },
    ]);
  });

  it('removes a vote, and records it once', async () => {
    await vote('sam-staff');
    await unvote('sam-staff');
    const response = await unvote('sam-staff');
    expect(ideaSchema.parse(response.body)).toMatchObject({
      voteCount: 0,
      hasVoted: false,
    });
    expect(historyFor('1002')).toHaveLength(2);
  });

  it('only ever changes your own vote', async () => {
    await vote('terry-staff');
    await vote('sam-staff');
    const response = await unvote('sam-staff');
    expect(ideaSchema.parse(response.body).voteCount).toBe(1);
  });

  it('is refused once voting has closed, and votes stay as they were', async () => {
    const idea = jira.ideas.get('1001');
    if (idea) idea.statusId = FRONT_OFFICE_STATUS.delivery;
    await createRefresher(db, jira).refresh();
    expect((await vote('sam-staff', '1001')).status).toBe(409);
    expect((await unvote('terry-staff', '1001')).status).toBe(409);
    const response = await get('/api/ideas/1001', 'terry-staff');
    expect(response.body).toMatchObject({ voteCount: 3, hasVoted: true });
  });

  it('is refused on a parked idea, even though its flag is on', async () => {
    expect((await vote('sam-staff', '1012')).status).toBe(409);
  });

  it('is refused when a PM turns the flag off', async () => {
    const idea = jira.ideas.get('1002');
    if (idea) idea.openToVoting = false;
    await createRefresher(db, jira).refresh();
    expect((await vote('sam-staff')).status).toBe(404);
    expect(historyFor('1002')).toEqual([]);
  });

  it('is refused for a board the person cannot see', async () => {
    expect((await vote('sam-staff', '2001')).status).toBe(404);
  });

  it('is refused for someone who has left', async () => {
    expect((await vote('lee-left')).status).toBe(401);
  });

  it('works while Jira is unavailable', async () => {
    jira.behaviour.failing = true;
    expect((await vote('sam-staff')).status).toBe(200);
  });
});

describe('voter names', () => {
  beforeEach(async () => {
    await createRefresher(db, jira).refresh();
  });

  it.each(['pat-pm', 'alex-admin'])('are shown to %s', async (userId) => {
    const response = await get('/api/ideas/1001/voters', userId);
    const names = votersSchema.parse(response.body).map((v) => v.displayName);
    // Lee has left, but the vote still counts.
    expect(names).toEqual(['Lee Leaver', 'Pat Placeholder', 'Terry Test']);
  });

  it('are refused to staff, and never sent with an idea', async () => {
    expect((await get('/api/ideas/1001/voters', 'sam-staff')).status).toBe(403);
    for (const path of ['/api/ideas/1001', '/api/boards/front-office/ideas']) {
      const { text } = await get(path, 'sam-staff');
      expect(text).not.toContain('Terry');
      expect(text).not.toContain('terry-staff');
    }
  });

  it('are refused to a PM who cannot see the board', async () => {
    db.delete(boardAccess)
      .where(
        and(
          eq(boardAccess.userId, 'pat-pm'),
          eq(boardAccess.boardId, 'operations'),
        ),
      )
      .run();
    expect((await get('/api/ideas/2001/voters', 'pat-pm')).status).toBe(404);
  });
});
