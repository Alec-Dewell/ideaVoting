import { currentUserSchema, demoUsersSchema } from '@idea-voting/shared';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './app.ts';
import { openDatabase, type Database } from './db/database.ts';
import { listVisibleIdeas } from './db/ideas.ts';
import { boardAccess } from './db/schema.ts';
import { seedIfEmpty } from './db/seed.ts';
import { createRefresher } from './ideas/refresh.ts';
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
  method: 'get' | 'post',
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
