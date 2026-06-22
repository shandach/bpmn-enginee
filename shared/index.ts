/**
 * Shared domain contract for the XMonitor Workflow Center.
 * Imported by both the server (engine + API) and the web client as `@xmonitor/shared`.
 */

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

/**
 * Roles drive both permissions (who can act) and BPMN routing. A UserTask's
 * `camunda:candidateGroups` value is one of these role ids — that is how the
 * engine knows which role a step belongs to.
 */
export type Role =
  | 'admin'
  | 'manager'
  | 'risk-manager'
  | 'lawyer'
  | 'operator'
  | 'viewer';

export const ROLES: Role[] = [
  'admin',
  'manager',
  'risk-manager',
  'lawyer',
  'operator',
  'viewer',
];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  manager: 'Manager',
  'risk-manager': 'Risk Manager',
  lawyer: 'Lawyer',
  operator: 'Operator',
  viewer: 'Viewer',
};

/** Roles allowed to author / run processes. Viewer is strictly read-only. */
export const AUTHORING_ROLES: Role[] = ['admin', 'manager'];

export interface User {
  id: string;
  name: string;
  role: Role;
  /** Optional job title, e.g. "Credit Manager", "Department Head". */
  title?: string;
  email?: string;
}

// ---------------------------------------------------------------------------
// Process definitions
// ---------------------------------------------------------------------------

export type ProcessStatus = 'active' | 'archived';

export interface ProcessDefinition {
  id: string;
  name: string;
  description: string;
  /** The BPMN 2.0 XML — the single source of truth for routing. */
  bpmnXml: string;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  status: ProcessStatus;
}

// ---------------------------------------------------------------------------
// Process instances
// ---------------------------------------------------------------------------

export type InstanceStatus =
  | 'running'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface ProcessInstance {
  /** Business id shown to users, e.g. "12458". */
  id: string;
  definitionId: string;
  definitionName: string;
  /** Display name, e.g. "Credit Approval #12458". */
  name: string;
  businessKey: string;
  createdBy: string;
  createdAt: string;
  status: InstanceStatus;
  /** BPMN element ids that currently have an open task / token. */
  currentElementIds: string[];
  /** Mock business payload (client name, loan amount, …). */
  data: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export type TaskStatus =
  | 'pending'
  | 'completed'
  | 'rejected'
  | 'skipped'
  | 'revision-requested';

export type Decision = 'approved' | 'rejected' | 'revision';

export interface Task {
  id: string;
  instanceId: string;
  instanceName: string;
  definitionId: string;
  /** BPMN element id this task represents. */
  elementId: string;
  name: string;
  role: Role;
  assigneeId: string;
  assigneeName: string;
  status: TaskStatus;
  createdAt: string;
  completedAt?: string;
  decision?: Decision;
  comment?: string;
}

// ---------------------------------------------------------------------------
// Audit / history (append-only)
// ---------------------------------------------------------------------------

export type HistoryType =
  | 'process-started'
  | 'task-created'
  | 'task-approved'
  | 'task-rejected'
  | 'task-revision'
  | 'service-executed'
  | 'gateway-evaluated'
  | 'process-completed'
  | 'process-rejected'
  | 'process-cancelled'
  | 'duplicate-prevented';

export interface HistoryEntry {
  id: string;
  instanceId: string;
  /** ISO timestamp. */
  ts: string;
  type: HistoryType;
  elementId?: string;
  elementName?: string;
  actorId?: string;
  actorName?: string;
  role?: Role;
  /** Human-readable line, e.g. "Credit Manager Approved". */
  action: string;
  detail?: string;
}

// ---------------------------------------------------------------------------
// API DTOs
// ---------------------------------------------------------------------------

export interface CreateProcessInput {
  name: string;
  description?: string;
  bpmnXml: string;
}

export interface UpdateProcessInput {
  name?: string;
  description?: string;
  bpmnXml?: string;
  status?: ProcessStatus;
}

export interface TaskActionInput {
  comment?: string;
}

export interface RunProcessInput {
  /** Optional override of the mock business payload. */
  data?: Record<string, unknown>;
}

export interface InstanceDetail extends ProcessInstance {
  tasks: Task[];
  history: HistoryEntry[];
  currentTasks: Task[];
}

/** Instance plus the current step/assignee, for the tracking table. */
export interface InstanceListItem extends ProcessInstance {
  currentStep?: string;
  currentAssignee?: string;
}

export interface TaskDetail extends Task {
  /** Mock process data shown on the task page. */
  data: Record<string, unknown>;
  instance: ProcessInstance;
}

export interface ApiError {
  error: string;
  detail?: string;
}

// ---------------------------------------------------------------------------
// Presentation helpers (shared so server + client agree on labels/tones)
// ---------------------------------------------------------------------------

export type Tone = 'blue' | 'amber' | 'green' | 'red' | 'slate' | 'violet';

export const INSTANCE_STATUS_META: Record<
  InstanceStatus,
  { label: string; tone: Tone }
> = {
  running: { label: 'Running', tone: 'blue' },
  pending: { label: 'Pending', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  completed: { label: 'Completed', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
};

export const TASK_STATUS_META: Record<TaskStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'amber' },
  completed: { label: 'Completed', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  skipped: { label: 'Skipped', tone: 'slate' },
  'revision-requested': { label: 'Revision Requested', tone: 'violet' },
};
