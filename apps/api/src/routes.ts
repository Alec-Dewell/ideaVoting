import type { ApiError, RefreshResult } from '@idea-voting/shared';
import { Router, type Response } from 'express';
import { currentUser, requireRole, requireUser } from './current-user.ts';
import type { Database } from './db/database.ts';
import { findVisibleIdea, listVisibleIdeas } from './db/ideas.ts';
import { listActiveUsers } from './db/users.ts';
import { presentIdeas } from './ideas/present.ts';
import type { Refresher } from './ideas/refresh.ts';

export interface RouteOptions {
  db: Database;
  refresher: Refresher;
  userSwitcher: boolean;
}

const canSeeBoard = (res: Response, boardId: string) =>
  currentUser(res).boards.some((board) => board.id === boardId);

/** Says the same whether something is private or missing, so it gives nothing away. */
function notFound(res: Response) {
  const body: ApiError = { error: 'Not found, or you cannot see it.' };
  res.status(404).json(body);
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

  routes.get('/boards/:boardId/ideas', (req, res) => {
    const { boardId } = req.params;
    if (!canSeeBoard(res, boardId)) return notFound(res);
    res.json(presentIdeas(db, listVisibleIdeas(db, boardId)));
  });

  routes.get('/ideas/:ideaId', (req, res) => {
    const idea = findVisibleIdea(db, req.params.ideaId);
    if (!idea || !canSeeBoard(res, idea.boardId)) return notFound(res);
    res.json(presentIdeas(db, [idea])[0]);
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
