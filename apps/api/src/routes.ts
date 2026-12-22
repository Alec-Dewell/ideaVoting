import { Router } from 'express';
import { currentUser, requireUser } from './current-user.ts';
import type { Database } from './db/database.ts';
import { listActiveUsers } from './db/users.ts';

export interface RouteOptions {
  db: Database;
  userSwitcher: boolean;
}

/** Every address that needs to know who is asking. */
export function createRoutes({ db, userSwitcher }: RouteOptions) {
  const routes = Router();
  routes.use(requireUser(db, userSwitcher));

  routes.get('/me', (_req, res) => {
    res.json(currentUser(res));
  });

  // Nobody gets this far if the switcher is off.
  routes.get('/demo-users', (_req, res) => {
    res.json(listActiveUsers(db));
  });

  return routes;
}
