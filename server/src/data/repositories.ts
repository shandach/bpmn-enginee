import type {
  HistoryEntry,
  ProcessDefinition,
  ProcessInstance,
  Role,
  Task,
  User,
} from '@xmonitor/shared';
import { store } from './store';
import { id, now } from '../util/id';

const byCreatedDesc = (a: { createdAt: string }, b: { createdAt: string }): number =>
  a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;

export const users = {
  list: (): User[] => [...store.users.values()],
  get: (uid: string): User | undefined => store.users.get(uid),
  byRole: (role: Role): User[] =>
    [...store.users.values()].filter((u) => u.role === role),
  upsert: (u: User): User => {
    store.users.set(u.id, u);
    return u;
  },
};

export const definitions = {
  list: (): ProcessDefinition[] => [...store.definitions.values()].sort(byCreatedDesc),
  get: (did: string): ProcessDefinition | undefined => store.definitions.get(did),
  save: (d: ProcessDefinition): ProcessDefinition => {
    store.definitions.set(d.id, d);
    return d;
  },
  remove: (did: string): boolean => store.definitions.delete(did),
};

export const instances = {
  list: (): ProcessInstance[] => [...store.instances.values()].sort(byCreatedDesc),
  get: (iid: string): ProcessInstance | undefined => store.instances.get(iid),
  byDefinition: (did: string): ProcessInstance[] =>
    [...store.instances.values()].filter((i) => i.definitionId === did),
  save: (i: ProcessInstance): ProcessInstance => {
    store.instances.set(i.id, i);
    return i;
  },
};

export const tasks = {
  list: (): Task[] => [...store.tasks.values()],
  get: (tid: string): Task | undefined => store.tasks.get(tid),
  byInstance: (iid: string): Task[] =>
    [...store.tasks.values()].filter((t) => t.instanceId === iid),
  byAssignee: (uid: string): Task[] =>
    [...store.tasks.values()].filter((t) => t.assigneeId === uid).sort(byCreatedDesc),
  save: (t: Task): Task => {
    store.tasks.set(t.id, t);
    return t;
  },
};

export const history = {
  /** Chronological (insertion order is the source of truth, ts is for display). */
  byInstance: (iid: string): HistoryEntry[] =>
    store.history.filter((h) => h.instanceId === iid),
  append: (entry: Omit<HistoryEntry, 'id' | 'ts'> & { ts?: string }): HistoryEntry => {
    const full: HistoryEntry = { ...entry, id: id('h'), ts: entry.ts ?? now() };
    store.history.push(full);
    return full;
  },
};
