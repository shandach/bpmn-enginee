import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { ROLE_LABELS } from '@xmonitor/shared';
import { useCurrentUser } from '../context/CurrentUserContext';

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function RoleSwitcher() {
  const { user, users, switchUser } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-100"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
          {user ? initials(user.name) : '?'}
        </div>
        <div className="hidden text-left sm:block">
          <div className="text-sm font-medium leading-tight text-slate-800">
            {user?.name ?? 'Loading…'}
          </div>
          <div className="text-xs leading-tight text-slate-500">
            {user ? (user.title ?? ROLE_LABELS[user.role]) : ''}
          </div>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl bg-white shadow-pop ring-1 ring-slate-200">
          <div className="border-b border-slate-100 px-3 py-2 text-xs font-medium uppercase tracking-wide text-slate-400">
            Switch user · demo
          </div>
          <div className="max-h-96 overflow-auto py-1">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  switchUser(u.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {initials(u.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-800">{u.name}</div>
                  <div className="truncate text-xs text-slate-500">
                    {u.title ?? ROLE_LABELS[u.role]} · {ROLE_LABELS[u.role]}
                  </div>
                </div>
                {u.id === user?.id && <Check className="h-4 w-4 shrink-0 text-brand-600" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
