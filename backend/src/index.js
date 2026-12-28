import { existsSync } from 'node:fs';
import { createApp } from './app.js';
import { openStore } from './database.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';
const store = await openStore({
  mysqlUrl: process.env.MYSQL_URL,
  mysqlPublicKey: process.env.MYSQL_PUBLIC_KEY,
  filename: process.env.SQLITE_FILE,
});
const { http, close } = await createApp(store);

http.listen(port, host, () => {
  console.log(`LiveTune API · http://${host}:${port} · ${store.type}`);
});
process.once('SIGINT', close);
process.once('SIGTERM', close);
