import { Link } from 'react-router-dom';
import { ArrowRight, Inbox } from 'lucide-react';
import { ROLE_LABELS, type Task } from '@xmonitor/shared';
import { useTasks } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import {
  Badge,
  EmptyState,
  ErrorState,
  PageHeader,
  Spinner,
  TaskStatusBadge,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';

function TaskCard({ task }: { task: Task }) {
  return (
    <Link
      to={`/workflow/tasks/${task.id}`}
      className="card flex items-center justify-between gap-4 p-4 transition-shadow hover:shadow-pop"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate font-medium text-slate-900">{task.instanceName}</p>
          <Badge tone="slate">{ROLE_LABELS[task.role]}</Badge>
        </div>
        <p className="mt-0.5 text-sm text-slate-500">
          {task.name} · Waiting for review
        </p>
      </div>
      <span className="btn-secondary btn-sm shrink-0">
        Open <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}

export function TaskInboxPage() {
  const { data: tasks = [], isLoading, error } = useTasks('mine');
  const { user } = useCurrentUser();

  const pending = tasks.filter((t) => t.status === 'pending');
  const done = tasks.filter((t) => t.status !== 'pending');

  return (
    <div>
      <PageHeader
        title="My Tasks"
        description={`Tasks assigned to ${user?.name ?? 'you'} (${
          user ? ROLE_LABELS[user.role] : ''
        }).`}
      />

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-700">
              Open tasks ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <EmptyState
                icon={<Inbox className="h-10 w-10" />}
                title="No open tasks"
                description="You're all caught up. New tasks routed to your role will appear here."
              />
            ) : (
              <div className="space-y-3">
                {pending.map((t) => (
                  <TaskCard key={t.id} task={t} />
                ))}
              </div>
            )}
          </section>

          {done.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Recently completed</h2>
              <div className="card divide-y divide-slate-100">
                {done.slice(0, 10).map((t) => (
                  <Link
                    key={t.id}
                    to={`/workflow/tasks/${t.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700">
                        {t.instanceName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {t.name}
                        {t.completedAt ? ` · ${formatDateTime(t.completedAt)}` : ''}
                      </p>
                    </div>
                    <TaskStatusBadge status={t.status} />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
