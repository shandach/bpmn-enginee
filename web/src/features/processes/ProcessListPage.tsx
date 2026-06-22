import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Archive, Copy, Eye, Pencil, Play, Plus, Trash2, Workflow } from 'lucide-react';
import { AUTHORING_ROLES, type ProcessDefinition } from '@xmonitor/shared';
import {
  useArchiveProcess,
  useCloneProcess,
  useDeleteProcess,
  useProcesses,
  useRunProcess,
} from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, ErrorState, Modal, PageHeader, Spinner } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { RowMenu } from '../../components/RowMenu';

export function ProcessListPage() {
  const { data, isLoading, error } = useProcesses();
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const toast = useToast();

  const run = useRunProcess();
  const clone = useCloneProcess();
  const archive = useArchiveProcess();
  const remove = useDeleteProcess();
  const [toDelete, setToDelete] = useState<ProcessDefinition | null>(null);

  const canAuthor = !!user && AUTHORING_ROLES.includes(user.role);

  const onRun = (def: ProcessDefinition) =>
    run.mutate(def.id, {
      onSuccess: (instance) => {
        toast.push(`Started ${instance.name}`, 'success');
        navigate(`/workflow/instances/${instance.id}`);
      },
      onError: (e) => toast.push((e as Error).message, 'error'),
    });

  const onClone = (def: ProcessDefinition) =>
    clone.mutate(def.id, {
      onSuccess: (c) => toast.push(`Cloned to "${c.name}"`, 'success'),
      onError: (e) => toast.push((e as Error).message, 'error'),
    });

  const onArchive = (def: ProcessDefinition) =>
    archive.mutate(def.id, {
      onSuccess: (d) =>
        toast.push(d.status === 'archived' ? `Archived ${d.name}` : `Restored ${d.name}`, 'success'),
      onError: (e) => toast.push((e as Error).message, 'error'),
    });

  const confirmDelete = () => {
    if (!toDelete) return;
    remove.mutate(toDelete.id, {
      onSuccess: () => toast.push(`Deleted ${toDelete.name}`, 'success'),
      onError: (e) => toast.push((e as Error).message, 'error'),
    });
    setToDelete(null);
  };

  return (
    <div>
      <PageHeader
        title="Processes"
        description="Design, run and manage BPMN workflows for branch operations."
        actions={
          canAuthor && (
            <Link to="/workflow/processes/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New Process
            </Link>
          )
        }
      />

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={(error as Error).message} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Workflow className="h-10 w-10" />}
          title="No processes yet"
          description="Create your first BPMN process to get started."
          action={
            canAuthor && (
              <Link to="/workflow/processes/new" className="btn-primary">
                <Plus className="h-4 w-4" /> New Process
              </Link>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Process</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Version</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((def) => (
                <tr key={def.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/workflow/processes/${def.id}/view`}
                      className="font-medium text-slate-900 hover:text-brand-700"
                    >
                      {def.name}
                    </Link>
                    {def.description && (
                      <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">
                        {def.description}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={def.status === 'active' ? 'green' : 'slate'}>
                      {def.status === 'active' ? 'Active' : 'Archived'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">v{def.version}</td>
                  <td className="px-5 py-3.5 text-slate-600">{formatDate(def.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      {canAuthor && def.status === 'active' && (
                        <button
                          className="btn-secondary btn-sm"
                          onClick={() => onRun(def)}
                          disabled={run.isPending}
                        >
                          <Play className="h-3.5 w-3.5" /> Run
                        </button>
                      )}
                      <RowMenu
                        items={[
                          {
                            label: 'View',
                            icon: Eye,
                            onClick: () => navigate(`/workflow/processes/${def.id}/view`),
                          },
                          ...(canAuthor
                            ? [
                                {
                                  label: 'Edit',
                                  icon: Pencil,
                                  onClick: () => navigate(`/workflow/processes/${def.id}/edit`),
                                },
                                { label: 'Clone', icon: Copy, onClick: () => onClone(def) },
                                {
                                  label: def.status === 'archived' ? 'Restore' : 'Archive',
                                  icon: Archive,
                                  onClick: () => onArchive(def),
                                },
                                {
                                  label: 'Delete',
                                  icon: Trash2,
                                  danger: true,
                                  onClick: () => setToDelete(def),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete process"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setToDelete(null)}>
              Cancel
            </button>
            <button className="btn-danger" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <span className="font-medium">{toDelete?.name}</span>?
          This cannot be undone. Existing instances are not affected.
        </p>
      </Modal>
    </div>
  );
}
