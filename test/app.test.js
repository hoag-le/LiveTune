import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io } from 'socket.io-client';
import { openStore } from '../server/database.js';
import { createApp } from '../server/app.js';

const event = { source: 'YouTube', viewer: 'An', comment: '!p gió biển', eventId: '1' };

async function fixture(t) {
  const db = await openStore({ filename: ':memory:' });
  const app = await createApp(db);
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
