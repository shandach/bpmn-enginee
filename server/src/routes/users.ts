import { Router } from 'express';
import { ROLE_LABELS, ROLES } from '@xmonitor/shared';
import { users } from '../data/repositories';
import { getUser } from '../http/context';

export const usersRouter = Router();

usersRouter.get('/', (_req, res) => {
  res.json(users.list());
});

usersRouter.get('/me', (req, res) => {
  res.json(getUser(req));
});

export const rolesRouter = Router();

rolesRouter.get('/', (_req, res) => {
  res.json(ROLES.map((role) => ({ role, label: ROLE_LABELS[role] })));
});
