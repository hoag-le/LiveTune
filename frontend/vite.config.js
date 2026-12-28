import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'BACKEND_');
  const target = env.BACKEND_URL || 'http://127.0.0.1:3001';
  // Preserve the browser's Host so the backend can check Origin on both transports.
  const proxy = {
    '/api': { target },
    '/audio': { target },
    '/socket.io': { target, ws: true },
  };
  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
  };
});
