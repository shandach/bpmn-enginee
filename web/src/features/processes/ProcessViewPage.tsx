import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Play } from 'lucide-react';
import { AUTHORING_ROLES } from '@xmonitor/shared';
import { useInstances, useProcess, useRunProcess } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useToast } from '../../context/ToastContext';
import {
  Card,
  ErrorState,
  InstanceStatusBadge,
  KeyValue,
  PageHeader,
  Spinner,
} from '../../components/ui';
import { BpmnViewer } from '../editor/BpmnViewer';
import { formatDateTime } from '../../lib/format';

export function ProcessViewPage() {
  const { id } = useParams();
  const { data: def, isLoading, error } = useProcess(id);
  const { data: allInstances = [] } = useInstances();
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const toast = useToast();
  const run = useRunProcess();

  const canAuthor = !!user && AUTHORING_ROLES.includes(user.role);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorState message={(error as Error).message} />;
  if (!def) return <ErrorState message="Process not found" />;

  const instances = allInstances.filter((i) => i.definitionId === def.id);

  const onRun = () =>
    run.mutate(def.id, {
      onSuccess: (instance) => {
        toast.push(`Started ${instance.name}`, 'success');
        navigate(`/workflow/instances/${instance.id}`);
      },
      onError: (e) => toast.push((e as Error).message, 'error'),
    });

  return (
    <div>
      <PageHeader
        breadcrumb={
          <Link to="/workflow/processes" className="hover:text-brand-700">
            Processes
          </Link>
        }
        title={def.name}
        description={def.description}
        actions={
          canAuthor && (
            <>
              <Link to={`/workflow/processes/${def.id}/edit`} className="btn-secondary">
                <Pencil className="h-4 w-4" /> Edit
              </Link>
              {def.status === 'active' && (
                <button className="btn-primary" onClick={onRun} disabled={run.isPending}>
                  <Play className="h-4 w-4" /> Run Process
                </button>
              )}
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden p-0 lg:col-span-2">
          <div className="h-[60vh] w-full">
            <BpmnViewer xml={def.bpmnXml} className="h-full w-full" />
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Details</h3>
            <KeyValue
              items={[
                { label: 'Status', value: def.status === 'active' ? 'Active' : 'Archived' },
                { label: 'Version', value: `v${def.version}` },
                { label: 'Created by', value: def.createdBy },
                { label: 'Created', value: formatDateTime(def.createdAt) },
                { label: 'Updated', value: formatDateTime(def.updatedAt) },
                { label: 'Instances', value: String(instances.length) },
              ]}
            />
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Recent instances</h3>
            {instances.length === 0 ? (
              <p className="text-sm text-slate-500">No instances yet. Run this process to create one.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {instances.slice(0, 8).map((i) => (
                  <li key={i.id}>
                    <Link
                      to={`/workflow/instances/${i.id}`}
                      className="flex items-center justify-between gap-2 py-2.5 hover:text-brand-700"
                    >
                      <span className="truncate text-sm font-medium text-slate-700">{i.name}</span>
                      <InstanceStatusBadge status={i.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
