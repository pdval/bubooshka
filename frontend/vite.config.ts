import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// В режиме разработки запросы /api/* проксируются на backend (порт 8080)
// с удалением префикса /api: /api/expenses/total -> http://localhost:8080/expenses/total
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
