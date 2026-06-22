import type {
  CreateProcessInput,
  Decision,
  HistoryEntry,
  InstanceDetail,
  InstanceListItem,
  ProcessDefinition,
  ProcessInstance,
  Task,
  TaskDetail,
  UpdateProcessInput,
  User,
} from '@xmonitor/shared';

const USER_KEY = 'xm-user-id';
export const DEFAULT_USER_ID = 'u_admin';

export function getUserId(): string {
  return localStorage.getItem(USER_KEY) ?? DEFAULT_USER_ID;
}
export function setUserId(uid: string): void {
  localStorage.setItem(USER_KEY, uid);
}

export class ApiClientError extends Error {
  status: number;
  detail?: string;
  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.detail = detail;
  }
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', 'x-user-id': getUserId() },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiClientError(
      (data as { error?: string }).error ?? res.statusText,
      res.status,
      (data as { detail?: string }).detail,
    );
  }
  return data as T;
}

export interface TaskActionResult {
  task: Task;
  instance: ProcessInstance;
}

export const api = {
  processes: {
    list: () => req<ProcessDefinition[]>('GET', '/processes'),
    get: (id: string) => req<ProcessDefinition>('GET', `/processes/${id}`),
    create: (input: CreateProcessInput) => req<ProcessDefinition>('POST', '/processes', input),
    update: (id: string, input: UpdateProcessInput) =>
      req<ProcessDefinition>('PUT', `/processes/${id}`, input),
    remove: (id: string) => req<void>('DELETE', `/processes/${id}`),
    clone: (id: string) => req<ProcessDefinition>('POST', `/processes/${id}/clone`),
    archive: (id: string) => req<ProcessDefinition>('POST', `/processes/${id}/archive`),
    run: (id: string) => req<ProcessInstance>('POST', `/processes/${id}/run`),
    generate: (prompt: string) =>
      req<{ bpmnXml: string }>('POST', '/processes/generate', { prompt }),
  },
  instances: {
    list: () => req<InstanceListItem[]>('GET', '/instances'),
    get: (id: string) => req<InstanceDetail>('GET', `/instances/${id}`),
    audit: (id: string) => req<HistoryEntry[]>('GET', `/instances/${id}/audit`),
    cancel: (id: string) => req<ProcessInstance>('POST', `/instances/${id}/cancel`),
  },
  tasks: {
    list: (scope?: 'mine' | 'all') =>
      req<Task[]>('GET', `/tasks${scope === 'all' ? '?scope=all' : ''}`),
    get: (id: string) => req<TaskDetail>('GET', `/tasks/${id}`),
    act: (id: string, decision: Decision, comment?: string) => {
      const path =
        decision === 'approved'
          ? 'approve'
          : decision === 'rejected'
            ? 'reject'
            : 'request-revision';
      return req<TaskActionResult>('POST', `/tasks/${id}/${path}`, { comment });
    },
  },
  users: {
    list: () => req<User[]>('GET', '/users'),
    me: () => req<User>('GET', '/users/me'),
  },
};
