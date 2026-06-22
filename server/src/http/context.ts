import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AUTHORING_ROLES, type User } from '@xmonitor/shared';
import { users } from '../data/repositories';

export interface AuthedRequest extends Request {
  user?: User;
}

/**
 * Simulated authentication: the logged-in employee is carried in the
 * `X-User-Id` header (set by the web client's role switcher). In production this
 * is replaced by XMonitor's real session/SSO. Defaults to the admin user.
 */
export const currentUser: RequestHandler = (req: AuthedRequest, _res, next) => {
  const headerId = req.header('x-user-id');
  req.user = (headerId ? users.get(headerId) : undefined) ?? users.get('u_admin');
  next();
};

export function getUser(req: AuthedRequest): User {
  return req.user ?? users.get('u_admin')!;
}

/** Wrap an async handler so rejected promises reach Express' error middleware. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/** Guard: only Admin/Manager may author or run processes. */
export const requireAuthoring: RequestHandler = (req, res, next) => {
  const user = getUser(req);
  if (!AUTHORING_ROLES.includes(user.role)) {
    res.status(403).json({
      error: 'Forbidden',
      detail: 'Authoring and running processes requires the Manager or Administrator role.',
    });
    return;
  }
  next();
};
