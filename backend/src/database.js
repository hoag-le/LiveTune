import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { songs } from './catalog.js';

// The same queries run on a fresh SQLite file or a dedicated MySQL database.
async function connect({ mysqlUrl, mysqlPublicKey, filename = '../data/livetune.db' }) {
  if (mysqlUrl) {
    const mysql = await import('mysql2/promise');
    const pool = mysql.createPool({
      uri: mysqlUrl,
      serverPublicKey: mysqlPublicKey ? readFileSync(mysqlPublicKey, 'utf8') : undefined,
    });
    return {
      type: 'mysql',
      async query(sql, args = []) {
        const [result] = await pool.execute(sql, args);
        return result;
      },
      close: () => pool.end(),
    };
  }

  const { DatabaseSync } = await import('node:sqlite');
  mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  return {
    type: 'sqlite',
    query(sql, args = []) {
      const stmt = db.prepare(sql);
      return sql.trim().startsWith('SELECT') ? stmt.all(...args) : stmt.run(...args);
    },
    close: () => db.close(),
  };
}

export async function openStore(options = {}) {
  const library = options.songs ?? songs;
  const { type, query, close } = await connect(options);
  const mysql = type === 'mysql';
  const suffix = mysql ? ' CHARACTER SET utf8mb4 COLLATE utf8mb4_bin' : '';
  const increment = mysql ? 'AUTO_INCREMENT' : 'AUTOINCREMENT';
  const ignore = mysql ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
  try {
    await query(`CREATE TABLE IF NOT EXISTS songs (
      id VARCHAR(64) PRIMARY KEY, title VARCHAR(100) NOT NULL,
      genre VARCHAR(50) NOT NULL, duration DOUBLE NOT NULL
    )${suffix}`);
    const update = mysql
      ? 'AS incoming ON DUPLICATE KEY UPDATE title=incoming.title, genre=incoming.genre, duration=incoming.duration'
      : 'ON CONFLICT(id) DO UPDATE SET title=excluded.title, genre=excluded.genre, duration=excluded.duration';
    const batchSize = 200;
    for (let i = 0; i < library.length; i += batchSize) {
      const batch = library.slice(i, i + batchSize);
      const rows = batch.map(() => '(?,?,?,?)').join(',');
      await query(`INSERT INTO songs (id,title,genre,duration) VALUES ${rows} ${update}`,
        batch.flatMap(song => [song.id, song.title, song.genre, song.duration]));
    }
    await query(`CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY ${increment},
      source VARCHAR(16) NOT NULL, eventId VARCHAR(64) NOT NULL,
      viewer VARCHAR(80) NOT NULL, songId VARCHAR(64) NOT NULL,
      status VARCHAR(12) NOT NULL DEFAULT 'waiting',
      createdAt BIGINT NOT NULL, endedAt BIGINT,
      UNIQUE (source, eventId), FOREIGN KEY (songId) REFERENCES songs(id)
    )${suffix}`);
  } catch (error) {
    await close();
    throw error;
  }

  const fields = 'id, source, viewer, songId, status, createdAt, endedAt';
  const songIds = library.map(song => song.id);
  const placeholders = songIds.map(() => '?').join(',') || 'NULL';
  return {
    type, close, songs: library,
    async add({ source, eventId, viewer, songId }) {
      const result = await query(`${ignore} INTO requests
        (source,eventId,viewer,songId,createdAt) VALUES (?,?,?,?,?)`,
        [source, eventId, viewer, songId, Date.now()]);
      return Boolean(mysql ? result.affectedRows : result.changes);
    },
    queue: () => query(`SELECT ${fields} FROM requests WHERE status='waiting' ORDER BY id`),
    history: () => query(`SELECT ${fields} FROM requests
      WHERE status IN ('played','skipped') AND songId IN (${placeholders})
      ORDER BY id DESC LIMIT 50`, songIds),
    finish: (id, status) => query(
      "UPDATE requests SET status=?, endedAt=? WHERE id=? AND status='waiting'",
      [status, Date.now(), id]),
  };
}
