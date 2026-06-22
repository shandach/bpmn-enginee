import { Link } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, Inbox, Plus, Workflow } from 'lucide-react';
import { AUTHORING_ROLES, ROLE_LABELS } from '@xmonitor/shared';
import { useInstances, useProcesses, useTasks } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import {
  EmptyState,
  InstanceStatusBadge,
  PageHeader,
  StatCard,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';

export function DashboardPage() {
  const { data: processes = [] } = useProcesses();
  const { data: instances = [] } = useInstances();
  const { data: tasks = [] } = useTasks('mine');
  const { user } = useCurrentUser();

  const activeProcesses = processes.filter((p) => p.status === 'active').length;
  const running = instances.filter((i) => i.status === 'running' || i.status === 'pending').length;
  const completed = instances.filter((i) => i.status === 'completed').length;
  const myOpen = tasks.filter((t) => t.status === 'pending');
  const canAuthor = !!user && AUTHORING_ROLES.includes(user.role);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.name?.split(' ')[0] ?? ''}`}
        description={`Workflow Center overview · signed in as ${
          user ? ROLE_LABELS[user.role] : ''
        }`}
        actions={
          canAuthor && (
            <Link to="/workflow/processes/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New Process
            </Link>
          )
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active processes" value={activeProcesses} icon={<Workflow className="h-5 w-5" />} />
        <StatCard label="Running instances" value={running} icon={<Activity className="h-5 w-5" />} />
        <StatCard label="My open tasks" value={myOpen.length} icon={<Inbox className="h-5 w-5" />} />
        <StatCard label="Completed" value={completed} icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">My open tasks</h2>
            <Link to="/workflow/tasks" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          {myOpen.length === 0 ? (
            <EmptyState title="Nothing waiting" description="Tasks routed to your role appear here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {myOpen.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <Link
                    to={`/workflow/tasks/${t.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:text-brand-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{t.instanceName}</p>
                      <p className="text-xs text-slate-400">{t.name}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent instances</h2>
            <Link to="/workflow/instances" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          {instances.length === 0 ? (
            <EmptyState title="No instances yet" description="Run a process to see it here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {instances.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link
                    to={`/workflow/instances/${i.id}`}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 hover:text-brand-700">
                        {i.name}
                      </p>
                      <p className="text-xs text-slate-400">{formatDateTime(i.createdAt)}</p>
                    </div>
                    <InstanceStatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
