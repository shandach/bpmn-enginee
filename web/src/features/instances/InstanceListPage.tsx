import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import type { InstanceStatus } from '@xmonitor/shared';
import { useInstances } from '../../api/hooks';
import {
  EmptyState,
  ErrorState,
  InstanceStatusBadge,
  PageHeader,
  Spinner,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';

const FILTERS: { label: string; value: InstanceStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Running', value: 'running' },
  { label: 'Completed', value: 'completed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' },
];

export function InstanceListPage() {
  const { data = [], isLoading, error } = useInstances();
  const [filter, setFilter] = useState<InstanceStatus | 'all'>('all');

  const rows = filter === 'all' ? data : data.filter((i) => i.status === filter);

  return (
    <div>
      <PageHeader
        title="Process Instances"
        description="Track every running and completed workflow across the bank."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
              filter === f.value
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={(error as Error).message} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-10 w-10" />}
          title="No instances"
          description="Run a process from the Processes page to create an instance."
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Instance</th>
                <th className="px-5 py-3">Current step</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((i) => (
                <tr key={i.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-500">#{i.id}</td>
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/workflow/instances/${i.id}`}
                      className="font-medium text-slate-900 hover:text-brand-700"
                    >
                      {i.name}
                    </Link>
                    <p className="text-xs text-slate-400">by {i.createdBy}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {i.currentStep ? (
                      <span>
                        {i.currentStep}
                        {i.currentAssignee && (
                          <span className="text-slate-400"> · {i.currentAssignee}</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{formatDateTime(i.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <InstanceStatusBadge status={i.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
