import { Router } from 'express';
import type { InstanceDetail, InstanceListItem } from '@xmonitor/shared';
import { history, instances, tasks } from '../data/repositories';
import { getUser } from '../http/context';
import { now } from '../util/id';

export const instancesRouter = Router();

instancesRouter.get('/', (req, res) => {
  const { status, definitionId } = req.query as { status?: string; definitionId?: string };
  let list = instances.list();
  if (status) list = list.filter((i) => i.status === status);
  if (definitionId) list = list.filter((i) => i.definitionId === definitionId);

  const enriched: InstanceListItem[] = list.map((i) => {
    const current = tasks.byInstance(i.id).find((t) => t.status === 'pending');
    return { ...i, currentStep: current?.name, currentAssignee: current?.assigneeName };
  });
  res.json(enriched);
});

instancesRouter.get('/:id', (req, res) => {
  const instance = instances.get(req.params.id);
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' });
    return;
  }
  const instanceTasks = tasks.byInstance(instance.id);
  const detail: InstanceDetail = {
    ...instance,
    tasks: instanceTasks,
    currentTasks: instanceTasks.filter((t) => t.status === 'pending'),
    history: history.byInstance(instance.id),
  };
  res.json(detail);
});

instancesRouter.get('/:id/audit', (req, res) => {
  const instance = instances.get(req.params.id);
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' });
    return;
  }
  res.json(history.byInstance(instance.id));
});

instancesRouter.post('/:id/cancel', (req, res) => {
  const instance = instances.get(req.params.id);
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' });
    return;
  }
  if (['completed', 'rejected', 'cancelled'].includes(instance.status)) {
    res.status(400).json({ error: `Instance is already ${instance.status}` });
    return;
  }
  const user = getUser(req);
  for (const t of tasks.byInstance(instance.id)) {
    if (t.status === 'pending') {
      t.status = 'skipped';
      tasks.save(t);
    }
  }
  instance.status = 'cancelled';
  instance.currentElementIds = [];
  instances.save(instance);
  history.append({
    instanceId: instance.id,
    type: 'process-cancelled',
    actorId: user.id,
    actorName: user.name,
    action: 'Process Cancelled',
    detail: `Cancelled by ${user.name}`,
    ts: now(),
  });
  res.json(instance);
});
