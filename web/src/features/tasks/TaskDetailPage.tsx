import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileText, RotateCcw, XCircle } from 'lucide-react';
import { ROLE_LABELS, type Decision } from '@xmonitor/shared';
import { useTask, useTaskAction } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Card,
  ErrorState,
  KeyValue,
  Modal,
  PageHeader,
  Spinner,
  TaskStatusBadge,
} from '../../components/ui';
import { formatDateTime, humanizeKey } from '../../lib/format';

const CONFIRM: Record<Decision, { title: string; body: string; btn: string; cls: string }> = {
  approved: {
    title: 'Confirm Approval',
    body: 'Are you sure you want to approve this request?',
    btn: 'Confirm',
    cls: 'btn-primary',
  },
  rejected: {
    title: 'Confirm Rejection',
    body: 'Are you sure you want to reject this request?',
    btn: 'Confirm',
    cls: 'btn-danger',
  },
  revision: {
    title: 'Request Revision',
    body: 'Send this request back to the previous step for revision?',
    btn: 'Send back',
    cls: 'btn-secondary',
  },
};

export function TaskDetailPage() {
  const { id } = useParams();
  const { data: task, isLoading, error } = useTask(id);
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const toast = useToast();
  const action = useTaskAction();

  const [comment, setComment] = useState('');
  const [confirm, setConfirm] = useState<Decision | null>(null);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorState message={(error as Error).message} />;
  if (!task) return <ErrorState message="Task not found" />;

  const isPending = task.status === 'pending';
  const canAct = !!user && isPending && (user.id === task.assigneeId || user.role === 'admin');

  const scalarItems = Object.entries(task.data)
    .filter(([, v]) => !Array.isArray(v))
    .map(([k, v]) => ({ label: humanizeKey(k), value: String(v) }));
  const listEntries = Object.entries(task.data).filter(([, v]) => Array.isArray(v)) as [
    string,
    unknown[],
  ][];

  const runAction = (decision: Decision) => {
    if (!id) return;
    action.mutate(
      { id, decision, comment: comment.trim() || undefined },
      {
        onSuccess: ({ instance }) => {
          const msg =
            decision === 'approved'
              ? instance.status === 'completed'
                ? 'Approved — process completed.'
                : 'Approved — routed to the next step.'
              : decision === 'rejected'
                ? 'Rejected — process ended per the diagram.'
                : 'Sent back for revision.';
          toast.push(msg, decision === 'rejected' ? 'info' : 'success');
          navigate(`/workflow/instances/${task.instanceId}`);
        },
        onError: (e) => toast.push((e as Error).message, 'error'),
      },
    );
    setConfirm(null);
  };

  return (
    <div>
      <PageHeader
        breadcrumb={
          <Link to="/workflow/tasks" className="hover:text-brand-700">
            My Tasks
          </Link>
        }
        title={task.name}
        description={
          <>
            <Link to={`/workflow/instances/${task.instanceId}`} className="hover:text-brand-700">
              {task.instanceName}
            </Link>{' '}
            · {ROLE_LABELS[task.role]}
          </>
        }
        actions={<TaskStatusBadge status={task.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Request details</h3>
            <KeyValue items={scalarItems} />
            {listEntries.map(([key, values]) => (
              <div key={key} className="mt-5">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {humanizeKey(key)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {values.map((v, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {String(v)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Decision</h3>
            <KeyValue
              items={[
                { label: 'Assignee', value: task.assigneeName },
                { label: 'Created', value: formatDateTime(task.createdAt) },
              ]}
            />

            {isPending && !canAct && (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                This task is assigned to {task.assigneeName}. Switch to that user to act on it.
              </p>
            )}

            {!isPending && (
              <div className="mt-4 rounded-lg bg-slate-50 px-3 py-3 text-sm">
                <div className="flex items-center gap-2 font-medium text-slate-700">
                  Decision recorded <TaskStatusBadge status={task.status} />
                </div>
                {task.comment && <p className="mt-1 text-slate-500">“{task.comment}”</p>}
              </div>
            )}

            {canAct && (
              <div className="mt-4 space-y-3">
                <div>
                  <label className="label">Comment (optional)</label>
                  <textarea
                    className="input min-h-[72px] resize-y"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Add a note for the audit trail…"
                  />
                </div>
                <button className="btn-primary w-full" onClick={() => setConfirm('approved')}>
                  <CheckCircle2 className="h-4 w-4" /> Approve
                </button>
                <button className="btn-danger w-full" onClick={() => setConfirm('rejected')}>
                  <XCircle className="h-4 w-4" /> Reject
                </button>
                <button className="btn-secondary w-full" onClick={() => setConfirm('revision')}>
                  <RotateCcw className="h-4 w-4" /> Request Revision
                </button>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="mb-1 text-sm font-semibold text-slate-900">Routing</h3>
            <p className="text-sm text-slate-500">
              On a decision, the Workflow Engine reads the BPMN diagram and assigns the next role
              automatically — never re-asking someone who has already acted.
            </p>
          </Card>
        </div>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm ? CONFIRM[confirm].title : ''}
        footer={
          confirm && (
            <>
              <button className="btn-secondary" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                className={CONFIRM[confirm].cls}
                onClick={() => runAction(confirm)}
                disabled={action.isPending}
              >
                {CONFIRM[confirm].btn}
              </button>
            </>
          )
        }
      >
        <p className="text-sm text-slate-600">{confirm ? CONFIRM[confirm].body : ''}</p>
        {comment.trim() && (
          <p className="mt-2 text-xs text-slate-400">Comment: “{comment.trim()}”</p>
        )}
      </Modal>
    </div>
  );
}
