import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes';
import { CurrentUserProvider } from './context/CurrentUserContext';
import { ToastProvider } from './context/ToastContext';
import './styles/index.css';

// StrictMode is intentionally omitted: bpmn-js modelers do not tolerate the
// double mount/unmount it performs in development.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1, staleTime: 4000 },
  },
});

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <ToastProvider>
      <CurrentUserProvider>
        <RouterProvider router={router} />
      </CurrentUserProvider>
    </ToastProvider>
  </QueryClientProvider>,
);
