import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Inbox, LayoutDashboard, Workflow } from 'lucide-react';
import { useTasks } from '../api/hooks';
import { RoleSwitcher } from './RoleSwitcher';

const NAV = [
  { to: '/workflow', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/workflow/processes', label: 'Processes', icon: Workflow, end: false },
  { to: '/workflow/instances', label: 'Instances', icon: Activity, end: false },
  { to: '/workflow/tasks', label: 'My Tasks', icon: Inbox, end: false },
];

export function AppLayout() {
  const { data: tasks = [] } = useTasks('mine');
  const pending = tasks.filter((t) => t.status === 'pending').length;

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-900 text-slate-200 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 font-bold text-white">
            X
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">XMonitor</div>
            <div className="text-[11px] text-slate-400">Workflow Center</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
              {item.label === 'My Tasks' && pending > 0 && (
                <span className="rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">
                  {pending}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4 text-[11px] text-slate-500">
          BPMN Process Engine · MVP
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
          <div className="text-sm text-slate-400">Xalq Bank · Branch Monitoring</div>
          <RoleSwitcher />
        </header>
        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-7xl px-6 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
