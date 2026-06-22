import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// The Workflow Center mounts under /workflow inside the XMonitor host app.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // @xmonitor/shared is consumed as TypeScript source from the monorepo, so keep
  // it out of the dependency pre-bundler and let Vite transpile it directly.
  optimizeDeps: {
    exclude: ['@xmonitor/shared'],
  },
  server: {
    port: 5173,
    // Allow serving the linked @xmonitor/shared package that lives above web/.
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
