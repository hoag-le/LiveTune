import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { get } from 'node:http';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { io } from 'socket.io-client';
import { openStore } from '../src/database.js';
import { createApp } from '../src/app.js';
import { localLibrary } from '../src/localLibrary.js';

const event = { source: 'YouTube', viewer: 'An', comment: '!p gió biển', eventId: '1' };

async function fixture(t, library) {
  const db = await openStore({ filename: ':memory:', songs: library?.songs });
  const app = await createApp(db, library?.files);
  app.http.listen(0, '127.0.0.1');
  await once(app.http, 'listening');
  t.after(app.close);
  const url = 'http://127.0.0.1:' + app.http.address().port;
  return {
    url,
    state: async () => (await fetch(url + '/api/state')).json(),
    post: (path, body, headers = {}) => fetch(url + '/api/' + path, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...headers },
    }),
  };
}

test('local MP3 in a relative dot directory supports playback, seeking and removal', async t => {
  if (spawnSync('ffprobe', ['-version']).error?.code === 'ENOENT') return t.skip('Requires ffprobe');
  const dir = mkdtempSync('.music-');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, '-Gió biển.MP3');
  copyFileSync('public/audio/gio-bien.mp3', file);
  const library = await localLibrary(dir);
  const { url, state, post } = await fixture(t, library);
  const [song] = (await state()).songs;
  const direct = { source: 'Studio', eventId: 'add', viewer: 'Streamer', songId: song.id, play: true };
  assert.equal((await post('requests', direct)).status, 201);
  const current = await state();
  assert.equal(current.queue[0].songId, song.id);
  assert.equal(current.playing, true);
  const path = url + '/audio/' + song.id + '.mp3';
  const audio = await fetch(path);
  assert.equal(audio.status, 200);
  assert.equal(audio.headers.get('content-type'), 'audio/mpeg');
  assert.deepEqual(Buffer.from(await audio.arrayBuffer()), readFileSync(file));
  assert.equal(library.files.get(song.id), resolve(file));
  assert.equal(song.title, '-Gió biển');
  assert.equal(song.genre, 'MP3');
  assert.ok(song.duration > 23 && song.duration < 24);
  const range = await fetch(path, { headers: { Range: 'bytes=0-15' } });
  assert.equal(range.status, 206);
  assert.equal((await range.arrayBuffer()).byteLength, 16);
  assert.equal((await fetch(url + '/audio/gio-bien.mp3')).status, 404);
  unlinkSync(file);
  assert.equal((await fetch(path)).status, 404);
});

test('API and Socket.IO require a local Host and a matching Origin when present', async t => {
  const { url } = await fixture(t);
  for (const path of ['/api/state', '/socket.io/?EIO=4&transport=polling']) {
    async function status(host, origin) {
      const headers = origin ? { host, origin } : { host };
      const [response] = await once(get(url + path, { headers }), 'response');
      response.resume();
      return response.statusCode;
    }
    assert.equal(await status('outside.invalid:3001', 'http://outside.invalid:3001'), 403);
    assert.equal(await status('outside.invalid'), 403);
    assert.equal(await status('localhost:5173', 'http://localhost:3001'), 403);
    assert.equal(await status('localhost:5173', 'http://localhost:5173'), 200);
  }
});

test('invalid and cross-origin submissions leave the queue unchanged', async t => {
  const { post, state } = await fixture(t);
  assert.equal((await post('requests', event, { origin: 'https://example.org' })).status, 403);
  assert.equal((await post('requests', { ...event, comment: '!p xyz' })).status, 400);
  assert.deepEqual((await state()).queue, []);
});

test('duplicate protection, reconnect, playback and stale skip guard', { timeout: 5000 }, async t => {
  const { url, state, post } = await fixture(t);
  const client = io(url, { transports: ['websocket'] });
  t.after(() => client.disconnect());
  assert.deepEqual((await once(client, 'state'))[0].queue, []);
  const update = once(client, 'state');
  const results = await Promise.all([post('requests', event), post('requests', event)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 201]);
  const [first] = (await update)[0].queue;
  client.disconnect();
  await post('requests', { ...event, eventId: '2', source: 'TikTok' });
  client.connect();
  assert.deepEqual((await once(client, 'state'))[0].queue.map(i => i.source), ['YouTube', 'TikTok']);
  const command = (action, position) => post('player', { action, id: first.id, position });
  await command('play');
  assert.equal((await state()).playing, true);
  await command('pause');
  assert.equal((await state()).playing, false);
  await command('seek', 5);
  assert.equal((await state()).position, 5);
  await command('skip');
  assert.equal((await command('skip')).status, 400);
  const result = await state();
  assert.equal(result.queue.length, 1);
  assert.equal(result.history[0].status, 'skipped');
});

test('server automatically advances once when the current track ends', { timeout: 5000 }, async t => {
  const { url, post, state } = await fixture(t);
  await post('requests', { ...event, play: true });
  await post('requests', { ...event, eventId: '2' });
  const { songs, queue } = await state();
  const client = io(url);
  t.after(() => client.disconnect());
  await once(client, 'state');
  const end = new Promise(resolve => client.on('state', s => {
    if (s.history.length) resolve(s);
  }));
  const duration = songs.find(song => song.id === queue[0].songId).duration;
  await post('player', { action: 'seek', id: queue[0].id, position: duration - 0.1 });
  const after = await end;
  assert.equal(after.history[0].status, 'played');
  assert.equal(after.queue[0].id, queue[1].id);
  assert.equal(after.playing, true);
});
