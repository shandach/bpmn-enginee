import { randomUUID } from 'node:crypto';

/** Short opaque id, optionally prefixed (e.g. `task_3f9a2c11`). */
export function id(prefix = ''): string {
  const raw = randomUUID().replace(/-/g, '').slice(0, 10);
  return prefix ? `${prefix}_${raw}` : raw;
}

/** Current time as an ISO string. */
export function now(): string {
  return new Date().toISOString();
}
