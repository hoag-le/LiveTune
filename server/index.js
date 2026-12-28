import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app.js';
import { openStore } from './database.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || 3001);
if (!dev && !existsSync('web/dist/index.html')) {
  console.error('Chạy npm run build trước npm start.');
  process.exit(1);
}

const store = await openStore({
  mysqlUrl: process.env.MYSQL_URL,
  mysqlPublicKey: process.env.MYSQL_PUBLIC_KEY,
  filename: process.env.SQLITE_FILE,
});
const { app, http, close } = await createApp(store);
let vite;
if (dev) {
  const { createServer } = await import('vite');
  vite = await createServer({
    root: resolve('web'),
    server: { middlewareMode: true, hmr: { server: http }, fs: { deny: [
      '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/server/**',
      '**/tasks/**', '**/SPEC.md',
    ] } },
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static('web/dist'));
  app.get('/overlay', (_req, res) => res.sendFile(resolve('web/dist/index.html')));
}

http.listen(port, '127.0.0.1', () => {
  console.log(`LiveTune · http://127.0.0.1:${port} · ${store.type}`);
});
async function shutdown() {
  await vite?.close();
  await close();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
