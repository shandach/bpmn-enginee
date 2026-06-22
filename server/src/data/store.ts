import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  HistoryEntry,
  ProcessDefinition,
  ProcessInstance,
  Task,
  User,
} from '@xmonitor/shared';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(dirname, '../../.data');
const SNAPSHOT = path.join(DATA_DIR, 'store.json');

export interface Store {
  users: Map<string, User>;
  definitions: Map<string, ProcessDefinition>;
  instances: Map<string, ProcessInstance>;
  tasks: Map<string, Task>;
  /** Append-only audit log, kept in chronological insertion order. */
  history: HistoryEntry[];
  /** Next instance business id (e.g. 12458, 12459, …). */
  instanceSeq: number;
}

export const store: Store = {
  users: new Map(),
  definitions: new Map(),
  instances: new Map(),
  tasks: new Map(),
  history: [],
  instanceSeq: 12458,
};

/** Wipe all state (used by tests before seeding). */
export function resetStore(): void {
  store.users.clear();
  store.definitions.clear();
  store.instances.clear();
  store.tasks.clear();
  store.history = [];
  store.instanceSeq = 12458;
}

/**
 * Persist a snapshot to disk so a dev-server restart keeps running processes.
 * This is the seam the real bank API will replace — nothing else depends on it.
 */
export function persist(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const snapshot = {
      users: [...store.users.values()],
      definitions: [...store.definitions.values()],
      instances: [...store.instances.values()],
      tasks: [...store.tasks.values()],
      history: store.history,
      instanceSeq: store.instanceSeq,
    };
    fs.writeFileSync(SNAPSHOT, JSON.stringify(snapshot, null, 2));
  } catch (err) {
    console.warn('[store] failed to persist snapshot:', err);
  }
}

/** Load a snapshot if present. Returns true when state was restored. */
export function hydrate(): boolean {
  try {
    if (!fs.existsSync(SNAPSHOT)) return false;
    const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf-8'));
    resetStore();
    for (const u of snap.users ?? []) store.users.set(u.id, u);
    for (const d of snap.definitions ?? []) store.definitions.set(d.id, d);
    for (const i of snap.instances ?? []) store.instances.set(i.id, i);
    for (const t of snap.tasks ?? []) store.tasks.set(t.id, t);
    store.history = snap.history ?? [];
    store.instanceSeq = snap.instanceSeq ?? 12458;
    return store.definitions.size > 0;
  } catch (err) {
    console.warn('[store] failed to hydrate snapshot:', err);
    return false;
  }
}
