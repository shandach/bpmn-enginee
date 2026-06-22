import {
  ROLE_LABELS,
  type Decision,
  type ProcessDefinition,
  type ProcessInstance,
  type Role,
  type Task,
  type User,
} from '@xmonitor/shared';
import { definitions, history, instances, tasks, users } from '../data/repositories';
import { id, now } from '../util/id';
import { buildInstanceData } from '../mock/creditApplication';
import { parseBpmn, type ProcessGraph } from './parse';
import { advance, type AdvanceResult, type EndStop, type Stop, type UserTaskStop } from './traverse';
import { store } from '../data/store';

function actorLabel(actor: User, role: Role): string {
  return actor.title ?? ROLE_LABELS[role];
}

/**
 * Start a new instance of a process definition and assign the first task by
 * walking the BPMN from its start event.
 */
export async function runProcess(
  def: ProcessDefinition,
  actor: User,
  dataOverride?: Record<string, unknown>,
): Promise<ProcessInstance> {
  const graph = await parseBpmn(def.bpmnXml);
  const instanceId = String(store.instanceSeq++);

  const instance: ProcessInstance = {
    id: instanceId,
    definitionId: def.id,
    definitionName: def.name,
    name: `${def.name.replace(/\s+Process$/i, '')} #${instanceId}`,
    businessKey: `WF-${instanceId}`,
    createdBy: actor.name,
    createdAt: now(),
    status: 'running',
    currentElementIds: [],
    data: dataOverride ?? buildInstanceData(def),
  };
  instances.save(instance);

  history.append({
    instanceId: instance.id,
    type: 'process-started',
    actorId: actor.id,
    actorName: actor.name,
    action: 'Process Started',
    detail: `Started by ${actor.name}`,
  });

  if (graph.startEventIds.length === 0) {
    throw new Error('BPMN has no start event');
  }
  const result = advance(graph, graph.startEventIds[0]);
  applyAdvance(graph, instance, result, actor);

  return instances.get(instance.id)!;
}

/**
 * Record an employee's decision on a task, then route automatically: close the
 * task, audit it, find the next step(s) in the BPMN and assign them — honouring
 * duplicate-assignment protection. Rejection branches are followed if the
 * diagram defines them.
 */
export async function completeTask(
  task: Task,
  decision: Decision,
  actor: User,
  comment?: string,
): Promise<ProcessInstance> {
  const instance = instances.get(task.instanceId);
  if (!instance) throw new Error(`Instance ${task.instanceId} not found`);
  const def = definitions.get(task.definitionId);
  if (!def) throw new Error(`Definition ${task.definitionId} not found`);

  task.status =
    decision === 'approved'
      ? 'completed'
      : decision === 'rejected'
        ? 'rejected'
        : 'revision-requested';
  task.completedAt = now();
  task.decision = decision;
  task.comment = comment;
  tasks.save(task);

  const verb =
    decision === 'approved'
      ? 'Approved'
      : decision === 'rejected'
        ? 'Rejected'
        : 'Requested Revision';
  history.append({
    instanceId: instance.id,
    type:
      decision === 'approved'
        ? 'task-approved'
        : decision === 'rejected'
          ? 'task-rejected'
          : 'task-revision',
    elementId: task.elementId,
    elementName: task.name,
    actorId: actor.id,
    actorName: actor.name,
    role: task.role,
    action: `${actorLabel(actor, task.role)} ${verb}`,
    detail: comment,
  });

  if (decision === 'revision') {
    handleRevision(instance, task);
    return instances.get(instance.id)!;
  }

  const graph = await parseBpmn(def.bpmnXml);
  const result = advance(graph, task.elementId, decision);
  applyAdvance(graph, instance, result, actor);
  return instances.get(instance.id)!;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function applyAdvance(
  _graph: ProcessGraph,
  instance: ProcessInstance,
  result: AdvanceResult,
  actor: User,
): void {
  for (const ev of result.events) {
    if (ev.type === 'service-executed') {
      history.append({
        instanceId: instance.id,
        type: 'service-executed',
        elementId: ev.elementId,
        elementName: ev.name,
        action: `Service Task executed${ev.name ? `: ${ev.name}` : ''}`,
      });
    } else {
      history.append({
        instanceId: instance.id,
        type: 'gateway-evaluated',
        elementId: ev.elementId,
        elementName: ev.name,
        action: `Gateway evaluated${ev.name ? `: ${ev.name}` : ''}`,
        detail: ev.detail,
      });
    }
  }

  for (const stop of result.stops) {
    if (stop.kind === 'userTask') createTaskForStop(instance, stop, actor);
  }

  instance.currentElementIds = openTaskElementIds(instance.id);

  const endStop = result.stops.find((s): s is EndStop => s.kind === 'end');
  if (endStop) {
    finalizeInstance(instance, endStop);
  } else if (instance.currentElementIds.length > 0) {
    instance.status = 'running';
  }
  instances.save(instance);
}

/**
 * Duplicate-Assignment Protection lives here. A task is created only if:
 *  - this element has no open task already (one open task per element),
 *  - this element was not already completed/rejected on this instance,
 *  - an eligible assignee of the role exists who has NOT already acted on this
 *    instance (never re-ask a participant who already approved/rejected).
 */
function createTaskForStop(
  instance: ProcessInstance,
  stop: UserTaskStop,
  actor: User,
): void {
  const instanceTasks = tasks.byInstance(instance.id);

  const openForElement = instanceTasks.find(
    (t) => t.elementId === stop.elementId && t.status === 'pending',
  );
  if (openForElement) return;

  const settledForElement = instanceTasks.some(
    (t) =>
      t.elementId === stop.elementId &&
      (t.status === 'completed' || t.status === 'rejected'),
  );
  if (settledForElement) {
    history.append({
      instanceId: instance.id,
      type: 'duplicate-prevented',
      elementId: stop.elementId,
      elementName: stop.name,
      action: `Duplicate prevented — "${stop.name}" was already processed`,
    });
    return;
  }

  const assignee = resolveAssignee(stop.role, instance.id);
  if (!assignee) {
    history.append({
      instanceId: instance.id,
      type: 'duplicate-prevented',
      elementId: stop.elementId,
      elementName: stop.name,
      role: stop.role,
      action: `No eligible ${ROLE_LABELS[stop.role]} left who has not already acted — "${stop.name}" not assigned`,
    });
    return;
  }

  const task: Task = {
    id: id('task'),
    instanceId: instance.id,
    instanceName: instance.name,
    definitionId: instance.definitionId,
    elementId: stop.elementId,
    name: stop.name,
    role: stop.role,
    assigneeId: assignee.id,
    assigneeName: assignee.name,
    status: 'pending',
    createdAt: now(),
  };
  tasks.save(task);

  history.append({
    instanceId: instance.id,
    type: 'task-created',
    elementId: stop.elementId,
    elementName: stop.name,
    actorId: assignee.id,
    actorName: assignee.name,
    role: stop.role,
    action: `Task "${stop.name}" assigned to ${assignee.title ?? assignee.name} (${ROLE_LABELS[stop.role]})`,
  });
  void actor; // actor is the previous approver; kept for symmetry / future audit.
}

/** Pick a user of `role` who has not already approved/rejected on this instance. */
function resolveAssignee(role: Role, instanceId: string): User | null {
  const participants = new Set(
    tasks
      .byInstance(instanceId)
      .filter((t) => t.status === 'completed' || t.status === 'rejected')
      .map((t) => t.assigneeId),
  );
  const eligible = users.byRole(role).filter((u) => !participants.has(u.id));
  return eligible[0] ?? null;
}

function openTaskElementIds(instanceId: string): string[] {
  return tasks
    .byInstance(instanceId)
    .filter((t) => t.status === 'pending')
    .map((t) => t.elementId);
}

function finalizeInstance(instance: ProcessInstance, end: EndStop): void {
  instance.status = end.outcome === 'rejected' ? 'rejected' : 'completed';
  for (const t of tasks.byInstance(instance.id)) {
    if (t.status === 'pending') {
      t.status = 'skipped';
      tasks.save(t);
    }
  }
  instance.currentElementIds = [];
  history.append({
    instanceId: instance.id,
    type: end.outcome === 'rejected' ? 'process-rejected' : 'process-completed',
    elementId: end.elementId,
    elementName: end.name,
    action: end.outcome === 'rejected' ? 'Process Rejected' : 'Process Completed',
  });
}

/**
 * "Request Revision" is the one sanctioned re-assignment: it returns the process
 * to the previous approver as a fresh task. It is fully audited and is therefore
 * not treated as an accidental duplicate.
 */
function handleRevision(instance: ProcessInstance, task: Task): void {
  const prior = tasks
    .byInstance(instance.id)
    .filter((t) => t.status === 'completed' && t.completedAt)
    .sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1))[0];

  if (prior) {
    const revision: Task = {
      id: id('task'),
      instanceId: instance.id,
      instanceName: instance.name,
      definitionId: instance.definitionId,
      elementId: prior.elementId,
      name: `${prior.name} (Revision)`,
      role: prior.role,
      assigneeId: prior.assigneeId,
      assigneeName: prior.assigneeName,
      status: 'pending',
      createdAt: now(),
    };
    tasks.save(revision);
    history.append({
      instanceId: instance.id,
      type: 'task-created',
      elementId: prior.elementId,
      elementName: revision.name,
      actorId: prior.assigneeId,
      actorName: prior.assigneeName,
      role: prior.role,
      action: `Revision requested — returned to ${prior.assigneeName}`,
    });
    instance.status = 'running';
  } else {
    instance.status = 'pending';
  }
  instance.currentElementIds = openTaskElementIds(instance.id);
  instances.save(instance);
  void task;
}
