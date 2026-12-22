import {
  DEMO_USER_HEADER,
  type ApiError,
  type CurrentUser,
  type Role,
} from '@idea-voting/shared';
import type { Request, RequestHandler, Response } from 'express';
import type { Database } from './db/database.ts';
import { findActiveUser } from './db/users.ts';

/**
 * Answers "who is this?". It looks the person up on every request, so a change
 * to their role or boards applies straight away.
 *
 * This is the only place that decides, so IV-3 can replace it with Microsoft
 * sign-in without changing the features.
 */
function identify(req: Request, db: Database, userSwitcher: boolean) {
  if (!userSwitcher) return null;
  const id = req.get(DEMO_USER_HEADER);
  return id ? findActiveUser(db, id) : null;
}

/** Stops a request unless it comes from a known, active person. */
export function requireUser(
  db: Database,
  userSwitcher: boolean,
): RequestHandler {
  return (req, res, next) => {
    const user = identify(req, db, userSwitcher);
    if (!user) {
      const body: ApiError = { error: 'You are not signed in.' };
      res.status(401).json(body);
      return;
    }
    res.locals['user'] = user;
    next();
  };
}

/** Stops anyone whose role is not on the list. Use after `requireUser`. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (_req, res, next) => {
    if (!roles.includes(currentUser(res).role)) {
      const body: ApiError = { error: 'You are not allowed to do this.' };
      res.status(403).json(body);
      return;
    }
    next();
  };
}

/** The person making the request. Use only on routes behind `requireUser`. */
export function currentUser(res: Response): CurrentUser {
  return res.locals['user'] as CurrentUser;
}
