import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ProcessListPage } from './features/processes/ProcessListPage';
import { ProcessViewPage } from './features/processes/ProcessViewPage';
import { EditorPage } from './features/editor/EditorPage';
import { InstanceListPage } from './features/instances/InstanceListPage';
import { InstanceDetailPage } from './features/instances/InstanceDetailPage';
import { TaskInboxPage } from './features/tasks/TaskInboxPage';
import { TaskDetailPage } from './features/tasks/TaskDetailPage';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/workflow" replace /> },
  {
    path: '/workflow',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'processes', element: <ProcessListPage /> },
      { path: 'processes/new', element: <EditorPage /> },
      { path: 'processes/:id/edit', element: <EditorPage /> },
      { path: 'processes/:id/view', element: <ProcessViewPage /> },
      { path: 'instances', element: <InstanceListPage /> },
      { path: 'instances/:id', element: <InstanceDetailPage /> },
      { path: 'tasks', element: <TaskInboxPage /> },
      { path: 'tasks/:id', element: <TaskDetailPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/workflow" replace /> },
]);
