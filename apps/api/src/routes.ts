import type { ApiError, RefreshResult, Voters } from '@idea-voting/shared';
import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { currentUser, requireRole, requireUser } from './current-user.ts';
import type { Database } from './db/database.ts';
import {
  findVisibleIdea,
  listVisibleIdeas,
  type VisibleIdea,
} from './db/ideas.ts';
import { listActiveUsers } from './db/users.ts';
import { addVote, listVoters, removeVote } from './db/votes.ts';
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
    const ideas = listVisibleIdeas(db, boardId);
    res.json(presentIdeas(db, ideas, currentUser(res).id));
  });

  /** An idea, but only if this person may see it now. */
  function findIdea(res: Response, ideaId: string) {
    const idea = findVisibleIdea(db, ideaId);
    return idea && canSeeBoard(res, idea.boardId) ? idea : null;
  }
  const sendIdea = (res: Response, idea: VisibleIdea) =>
    res.json(presentIdeas(db, [idea], currentUser(res).id)[0]);

  routes.get('/ideas/:ideaId', (req, res) => {
    const idea = findIdea(res, req.params.ideaId);
    if (!idea) return notFound(res);
    sendIdea(res, idea);
  });

  /** Adds or removes the person's own vote, if voting is open. */
  const changeVote =
    (change: typeof addVote): RequestHandler<{ ideaId: string }> =>
    (req, res) => {
      const idea = findIdea(res, req.params.ideaId);
      if (!idea) return notFound(res);
      if (idea.status !== 'open-for-votes') {
        const body: ApiError = { error: 'Voting on this idea has closed.' };
        res.status(409).json(body);
        return;
      }
      change(db, {
        userId: currentUser(res).id,
        jiraIssueId: idea.jiraIssueId,
      });
      sendIdea(res, idea);
    };
  routes.put('/ideas/:ideaId/vote', changeVote(addVote));
  routes.delete('/ideas/:ideaId/vote', changeVote(removeVote));

  routes.get(
    '/ideas/:ideaId/voters',
    requireRole('pm', 'admin'),
    (req: Request<{ ideaId: string }>, res) => {
      const idea = findIdea(res, req.params.ideaId);
      if (!idea) return notFound(res);
      const body: Voters = listVoters(db, idea.jiraIssueId).map((voter) => ({
        ...voter,
        votedAt: voter.votedAt.toISOString(),
      }));
      res.json(body);
    },
  );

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
