import type { ApiError, RefreshResult } from '@idea-voting/shared';
import { Router } from 'express';
import { currentUser, requireRole, requireUser } from './current-user.ts';
import type { Database } from './db/database.ts';
import { listActiveUsers } from './db/users.ts';
import type { Refresher } from './ideas/refresh.ts';

export interface RouteOptions {
  db: Database;
  refresher: Refresher;
  userSwitcher: boolean;
}

/** Every address that needs to know who is asking. */
export function createRoutes({ db, refresher, userSwitcher }: RouteOptions) {
  const routes = Router();
  routes.use(requireUser(db, userSwitcher));

  routes.get('/me', (_req, res) => {
    res.json(currentUser(res));
  });

  // Nobody gets this far if the switcher is off.
  routes.get('/demo-users', (_req, res) => {
    res.json(listActiveUsers(db));
  });

  routes.post('/refresh', requireRole('pm', 'admin'), async (_req, res) => {
    if (await refresher.refresh()) {
      const body: RefreshResult = { refreshedAt: new Date().toISOString() };
      res.json(body);
      return;
    }
    const body: ApiError = {
      error: 'Some ideas could not be refreshed. Showing the last good copy.',
    };
    res.status(503).json(body);
  });

  return routes;
}
