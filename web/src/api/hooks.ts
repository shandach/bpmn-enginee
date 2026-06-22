import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Decision, UpdateProcessInput } from '@xmonitor/shared';
import { api } from './client';

export const qk = {
  processes: ['processes'] as const,
  process: (id: string) => ['process', id] as const,
  instances: ['instances'] as const,
  instance: (id: string) => ['instance', id] as const,
  tasks: (scope: string) => ['tasks', scope] as const,
  task: (id: string) => ['task', id] as const,
  users: ['users'] as const,
};

export const useProcesses = () =>
  useQuery({ queryKey: qk.processes, queryFn: api.processes.list });

export const useProcess = (id?: string) =>
  useQuery({ queryKey: qk.process(id ?? ''), queryFn: () => api.processes.get(id!), enabled: !!id });

export const useInstances = () =>
  useQuery({ queryKey: qk.instances, queryFn: api.instances.list });

export const useInstance = (id?: string) =>
  useQuery({
    queryKey: qk.instance(id ?? ''),
    queryFn: () => api.instances.get(id!),
    enabled: !!id,
  });

export const useTasks = (scope: 'mine' | 'all' = 'mine') =>
  useQuery({ queryKey: qk.tasks(scope), queryFn: () => api.tasks.list(scope) });

export const useTask = (id?: string) =>
  useQuery({ queryKey: qk.task(id ?? ''), queryFn: () => api.tasks.get(id!), enabled: !!id });

export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: api.users.list });

/** Invalidate everything that a routing action can change. */
function useWorkflowInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: qk.instances });
    qc.invalidateQueries({ queryKey: ['instance'] });
    qc.invalidateQueries({ queryKey: ['tasks'] });
    qc.invalidateQueries({ queryKey: ['task'] });
  };
}

export function useRunProcess() {
  const invalidate = useWorkflowInvalidate();
  return useMutation({ mutationFn: (id: string) => api.processes.run(id), onSuccess: invalidate });
}

export function useTaskAction() {
  const invalidate = useWorkflowInvalidate();
  return useMutation({
    mutationFn: (vars: { id: string; decision: Decision; comment?: string }) =>
      api.tasks.act(vars.id, vars.decision, vars.comment),
    onSuccess: invalidate,
  });
}

export function useCloneProcess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.processes.clone(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.processes }),
  });
}

export function useArchiveProcess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.processes.archive(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.processes }),
  });
}

export function useDeleteProcess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.processes.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.processes }),
  });
}

export function useSaveProcess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: UpdateProcessInput }) =>
      api.processes.update(vars.id, vars.input),
    onSuccess: (def) => {
      qc.invalidateQueries({ queryKey: qk.processes });
      qc.invalidateQueries({ queryKey: qk.process(def.id) });
    },
  });
}

export function useCancelInstance() {
  const invalidate = useWorkflowInvalidate();
  return useMutation({ mutationFn: (id: string) => api.instances.cancel(id), onSuccess: invalidate });
}
