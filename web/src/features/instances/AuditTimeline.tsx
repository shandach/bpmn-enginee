import type { HistoryEntry, HistoryType } from '@xmonitor/shared';
import { formatTime } from '../../lib/format';

const DOT: Record<HistoryType, string> = {
  'process-started': 'bg-brand-500',
  'task-created': 'bg-slate-300',
  'task-approved': 'bg-emerald-500',
  'task-rejected': 'bg-red-500',
  'task-revision': 'bg-violet-500',
  'service-executed': 'bg-blue-400',
  'gateway-evaluated': 'bg-slate-400',
  'process-completed': 'bg-emerald-600',
  'process-rejected': 'bg-red-600',
  'process-cancelled': 'bg-slate-500',
  'duplicate-prevented': 'bg-amber-500',
};

export function AuditTimeline({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }
  return (
    <ol>
      {entries.map((e, i) => (
        <li key={e.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[e.type] ?? 'bg-slate-300'}`} />
            {i < entries.length - 1 && <span className="w-px flex-1 bg-slate-200" />}
          </div>
          <div className="pb-4">
            <time className="text-xs tabular-nums text-slate-400">{formatTime(e.ts)}</time>
            <p className="text-sm font-medium text-slate-800">{e.action}</p>
            {e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
