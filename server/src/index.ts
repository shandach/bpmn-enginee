import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { hydrate, persist } from './data/store';
import { seed } from './data/seed';
import { currentUser } from './http/context';
import { processesRouter } from './routes/processes';
import { instancesRouter } from './routes/instances';
import { tasksRouter } from './routes/tasks';
import { rolesRouter, usersRouter } from './routes/users';

const PORT = Number(process.env.PORT ?? 4000);

// Restore the previous snapshot, or seed a fresh dataset. Delete server/.data to reset.
if (!hydrate()) {
  seed();
  console.log('[server] seeded fresh dataset');
} else {
  console.log('[server] restored snapshot from .data/store.json');
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '4mb' })); // BPMN XML can be large
app.use(currentUser);

// Persist a snapshot after every successful mutating request.
app.use((req: Request, res: Response, next: NextFunction) => {
  res.on('finish', () => {
    if (req.method !== 'GET' && res.statusCode < 400) persist();
  });
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'xmonitor-workflow-engine' });
});

app.use('/api/processes', processesRouter);
app.use('/api/instances', instancesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/users', usersRouter);
app.use('/api/roles', rolesRouter);

// Central error handler.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server] error:', err);
  res.status(500).json({
    error: 'Internal error',
    detail: err instanceof Error ? err.message : String(err),
  });
});

app.listen(PORT, () => {
  console.log(`[server] Workflow Engine API listening on http://localhost:${PORT}`);
});
