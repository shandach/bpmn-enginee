import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { useCancelInstance, useInstance, useProcess } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useToast } from '../../context/ToastContext';
import {
  Card,
  ErrorState,
  InstanceStatusBadge,
  KeyValue,
  Modal,
  PageHeader,
  Spinner,
  TaskStatusBadge,
} from '../../components/ui';
import { BpmnViewer } from '../editor/BpmnViewer';
import { AuditTimeline } from './AuditTimeline';
import { formatDateTime } from '../../lib/format';

export function InstanceDetailPage() {
  const { id } = useParams();
  const { data: instance, isLoading, error } = useInstance(id);
  const { data: def } = useProcess(instance?.definitionId);
  const { user } = useCurrentUser();
  const toast = useToast();
  const cancel = useCancelInstance();
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorState message={(error as Error).message} />;
  if (!instance) return <ErrorState message="Instance not found" />;

  const isRunning = instance.status === 'running' || instance.status === 'pending';
  const canCancel = isRunning && (user?.role === 'admin' || user?.role === 'manager');

  const onCancel = () => {
    cancel.mutate(instance.id, {
      onSuccess: () => toast.push('Instance cancelled', 'info'),
      onError: (e) => toast.push((e as Error).message, 'error'),
    });
    setConfirmCancel(false);
  };

  return (
    <div>
      <PageHeader
        breadcrumb={
          <Link to="/workflow/instances" className="hover:text-brand-700">
            Instances
          </Link>
        }
        title={instance.name}
        description={`#${instance.id} · ${instance.definitionName}`}
        actions={
          <>
            <InstanceStatusBadge status={instance.status} />
            {canCancel && (
              <button className="btn-secondary btn-sm" onClick={() => setConfirmCancel(true)}>
                <Ban className="h-4 w-4" /> Cancel
              </button>
            )}
          </>
        }
      />

      <Card className="mb-6 p-5">
        <KeyValue
          items={[
            {
              label: 'Process',
              value: (
                <Link
                  to={`/workflow/processes/${instance.definitionId}/view`}
                  className="text-brand-700 hover:underline"
                >
                  {instance.definitionName}
                </Link>
              ),
            },
            { label: 'Created by', value: instance.createdBy },
            { label: 'Created at', value: formatDateTime(instance.createdAt) },
            {
              label: 'Current step',
              value:
                instance.currentTasks.length > 0
                  ? instance.currentTasks.map((t) => `${t.name} (${t.assigneeName})`).join(', ')
                  : '—',
            },
          ]}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden p-0 lg:col-span-2">
          <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
            Diagram
          </div>
          <div className="h-[48vh] w-full">
            {def ? (
              <BpmnViewer
                xml={def.bpmnXml}
                highlight={instance.currentElementIds}
                className="h-full w-full"
              />
            ) : (
              <Spinner />
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">Audit Trail</h3>
          <AuditTimeline entries={instance.history} />
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
          Steps
        </div>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Step</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Assignee</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Completed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {instance.tasks.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-4 text-slate-400">
                  No steps yet.
                </td>
              </tr>
            ) : (
              instance.tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <Link to={`/workflow/tasks/${t.id}`} className="font-medium text-slate-800 hover:text-brand-700">
                      {t.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 capitalize text-slate-600">{t.role.replace('-', ' ')}</td>
                  <td className="px-5 py-3 text-slate-600">{t.assigneeName}</td>
                  <td className="px-5 py-3">
                    <TaskStatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-3 text-slate-500">
                    {t.completedAt ? formatDateTime(t.completedAt) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel instance"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirmCancel(false)}>
              Keep running
            </button>
            <button className="btn-danger" onClick={onCancel}>
              Cancel instance
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to cancel <span className="font-medium">{instance.name}</span>? Open
          tasks will be closed and the instance marked cancelled.
        </p>
      </Modal>
    </div>
  );
}
