import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The frontend calls "/api/..." and Vite forwards it to Express. This keeps
    // the browser on one origin in development, so no CORS surprises and the
    // same relative URLs work in production behind a reverse proxy.
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
