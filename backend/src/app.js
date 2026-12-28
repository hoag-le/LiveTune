import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createPlayer } from './player.js';
import { InputError } from './catalog.js';

export async function createApp(store) {
  const app = express();
  app.use('/audio', express.static('public/audio'));
  const http = createServer(app);
  const io = new Server(http, {
    allowRequest(req, done) {
      done(null, !req.headers.origin || req.headers.origin === 'http://' + req.headers.host);
    },
  });
  const player = await createPlayer(store, state => io.emit('state', state));
  io.on('connection', socket => socket.emit('state', player.snapshot()));

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['localhost', '127.0.0.1'].includes(req.hostname)
      || (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) {
      return res.sendStatus(403);
    }
    if (req.method === 'POST' && !req.is('application/json')) return res.sendStatus(415);
    next();
  }, express.json({ limit: '8kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, database: store.type }));
  app.get('/api/state', (_req, res) => res.json(player.snapshot()));
  app.post('/api/requests', async (req, res) => {
    const result = await player.request(req.body);
    res.status(result.added ? 201 : 200).json(result);
  });
  app.post('/api/player', async (req, res) => res.json(await player.control(req.body)));
  app.use('/api', (_req, res) => res.sendStatus(404));
  app.use((error, _req, res, _next) => {
    if (error instanceof InputError) return res.status(400).json({ error: error.message });
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: 'Dữ liệu không hợp lệ.' });
    }
    console.error('Lỗi xử lý yêu cầu', error.message);
    res.status(500).json({ error: 'Không thể cập nhật hàng chờ.' });
  });

  return {
    app, http,
    async close() {
      player.stop();
      await io.close();
      await store.close();
    },
  };
}
