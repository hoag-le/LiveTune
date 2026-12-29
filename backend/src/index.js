import { localLibrary } from './localLibrary.js';
import { existsSync } from 'node:fs';
import { createApp } from './app.js';
import { openStore } from './database.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';
let library;
if (process.env.MUSIC_DIR) {
  try {
    library = await localLibrary(process.env.MUSIC_DIR);
  } catch (error) {
    console.error('Không thể nạp MUSIC_DIR.', error.message);
    process.exit(1);
  }
}
const store = await openStore({
  songs: library?.songs,
  mysqlUrl: process.env.MYSQL_URL,
  mysqlPublicKey: process.env.MYSQL_PUBLIC_KEY,
  filename: process.env.SQLITE_FILE,
});
const { http, close } = await createApp(store, library?.files);

http.listen(port, host, () => {
  console.log(`LiveTune API · http://${host}:${port} · ${store.type}`);
});
process.once('SIGINT', close);
process.once('SIGTERM', close);
