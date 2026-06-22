import { Router } from 'express';
import type {
  CreateProcessInput,
  ProcessDefinition,
  UpdateProcessInput,
} from '@xmonitor/shared';
import { definitions, instances } from '../data/repositories';
import { id, now } from '../util/id';
import { runProcess } from '../engine/engine';
import { generateBpmn } from '../engine/generate';
import { asyncHandler, getUser, requireAuthoring } from '../http/context';

export const processesRouter = Router();

processesRouter.get('/', (_req, res) => {
  res.json(definitions.list());
});

// AI Assistant seam: turn a text description into BPMN XML (heuristic stub today).
processesRouter.post('/generate', requireAuthoring, (req, res) => {
  const prompt = (req.body?.prompt as string | undefined)?.trim();
  if (!prompt) {
    res.status(400).json({ error: 'prompt is required' });
    return;
  }
  res.json({ bpmnXml: generateBpmn(prompt) });
});

processesRouter.get('/:id', (req, res) => {
  const def = definitions.get(req.params.id);
  if (!def) {
    res.status(404).json({ error: 'Process not found' });
    return;
  }
  res.json(def);
});

processesRouter.post('/', requireAuthoring, (req, res) => {
  const body = req.body as CreateProcessInput;
  if (!body?.name || !body?.bpmnXml) {
    res.status(400).json({ error: 'name and bpmnXml are required' });
    return;
  }
  const user = getUser(req);
  const ts = now();
  const def: ProcessDefinition = {
    id: id('def'),
    name: body.name.trim(),
    description: body.description?.trim() ?? '',
    bpmnXml: body.bpmnXml,
    version: 1,
    createdBy: user.name,
    createdAt: ts,
    updatedAt: ts,
    status: 'active',
  };
  definitions.save(def);
  res.status(201).json(def);
});

processesRouter.put('/:id', requireAuthoring, (req, res) => {
  const def = definitions.get(req.params.id);
  if (!def) {
    res.status(404).json({ error: 'Process not found' });
    return;
  }
  const body = req.body as UpdateProcessInput;
  const next: ProcessDefinition = {
    ...def,
    name: body.name?.trim() ?? def.name,
    description: body.description?.trim() ?? def.description,
    bpmnXml: body.bpmnXml ?? def.bpmnXml,
    status: body.status ?? def.status,
    version: body.bpmnXml && body.bpmnXml !== def.bpmnXml ? def.version + 1 : def.version,
    updatedAt: now(),
  };
  definitions.save(next);
  res.json(next);
});

processesRouter.delete('/:id', requireAuthoring, (req, res) => {
  const def = definitions.get(req.params.id);
  if (!def) {
    res.status(404).json({ error: 'Process not found' });
    return;
  }
  definitions.remove(req.params.id);
  res.status(204).end();
});

processesRouter.post('/:id/clone', requireAuthoring, (req, res) => {
  const def = definitions.get(req.params.id);
  if (!def) {
    res.status(404).json({ error: 'Process not found' });
    return;
  }
  const user = getUser(req);
  const ts = now();
  const clone: ProcessDefinition = {
    ...def,
    id: id('def'),
    name: `${def.name} (Copy)`,
    version: 1,
    status: 'active',
    createdBy: user.name,
    createdAt: ts,
    updatedAt: ts,
  };
  definitions.save(clone);
  res.status(201).json(clone);
});

processesRouter.post('/:id/archive', requireAuthoring, (req, res) => {
  const def = definitions.get(req.params.id);
  if (!def) {
    res.status(404).json({ error: 'Process not found' });
    return;
  }
  const next: ProcessDefinition = {
    ...def,
    status: def.status === 'archived' ? 'active' : 'archived',
    updatedAt: now(),
  };
  definitions.save(next);
  res.json(next);
});

processesRouter.post(
  '/:id/run',
  requireAuthoring,
  asyncHandler(async (req, res) => {
    const def = definitions.get(req.params.id);
    if (!def) {
      res.status(404).json({ error: 'Process not found' });
      return;
    }
    if (def.status === 'archived') {
      res.status(400).json({ error: 'Cannot run an archived process' });
      return;
    }
    const user = getUser(req);
    const instance = await runProcess(def, user, req.body?.data);
    res.status(201).json(instance);
  }),
);

processesRouter.get('/:id/instances', (req, res) => {
  res.json(instances.byDefinition(req.params.id));
});
