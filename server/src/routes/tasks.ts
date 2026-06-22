import { Router } from 'express';
import type { Decision, TaskDetail } from '@xmonitor/shared';
import { instances, tasks } from '../data/repositories';
import { completeTask } from '../engine/engine';
import { asyncHandler, getUser } from '../http/context';

export const tasksRouter = Router();

/**
 * Task inbox. By default returns the current user's tasks ("My Tasks").
 * `?scope=all` lets an admin/manager see every task; `?status=pending` filters.
 */
tasksRouter.get('/', (req, res) => {
  const user = getUser(req);
  const { scope, status } = req.query as { scope?: string; status?: string };
  const canSeeAll = user.role === 'admin' || user.role === 'manager';

  let list =
    scope === 'all' && canSeeAll ? tasks.list() : tasks.byAssignee(user.id);
  if (status) list = list.filter((t) => t.status === status);

  // Open tasks first, then most recent.
  list = list.sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (b.status === 'pending' && a.status !== 'pending') return 1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
  res.json(list);
});

tasksRouter.get('/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  const instance = instances.get(task.instanceId);
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' });
    return;
  }
  const detail: TaskDetail = { ...task, data: instance.data, instance };
  res.json(detail);
});

function act(decision: Decision) {
  return asyncHandler(async (req, res) => {
    const task = tasks.get(req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    if (task.status !== 'pending') {
      res.status(409).json({ error: `Task is already ${task.status}` });
      return;
    }
    const user = getUser(req);
    const isAssignee = user.id === task.assigneeId;
    if (!isAssignee && user.role !== 'admin') {
      res.status(403).json({
        error: 'Forbidden',
        detail: 'Only the assigned employee (or an administrator) can act on this task.',
      });
      return;
    }
    const comment = (req.body?.comment as string | undefined)?.trim() || undefined;
    const instance = await completeTask(task, decision, user, comment);
    res.json({ task: tasks.get(task.id), instance });
  });
}

tasksRouter.post('/:id/approve', act('approved'));
tasksRouter.post('/:id/reject', act('rejected'));
tasksRouter.post('/:id/request-revision', act('revision'));
