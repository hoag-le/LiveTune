import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRequest, songs } from '../server/catalog.js';
import { openStore } from '../server/database.js';
import { statSync } from 'node:fs';

const event = { source: 'TikTok', eventId: 'evt1', viewer: 'Hà', comment: '!p mua dau mua' };

test('five playable samples and Vietnamese command matching', () => {
  assert.equal(songs.length, 5);
  for (const song of songs) {
    assert.ok(statSync('web/public/audio/' + song.id + '.mp3').size > 1000);
    assert.equal(parseRequest({ ...event, comment: '!p ' + song.title }).songId, song.id);
  }
  assert.equal(parseRequest(event).songId, 'mua-dau-mua');
  assert.throws(() => parseRequest({ ...event, comment: '!p unknown' }), /Không tìm/);
  assert.throws(() => parseRequest({ ...event, comment: 'hello' }), /Nhập/);
  assert.throws(() => parseRequest({ ...event, source: 'invalid' }), /Kiểm tra/);
});

test('same event only once per platform, FIFO and history', async t => {
  const db = await openStore({ filename: ':memory:' });
  t.after(() => db.close());
  assert.equal(await db.add(parseRequest(event)), true);
  assert.equal(await db.add(parseRequest(event)), false);
  assert.equal(await db.add(parseRequest({ ...event, source: 'YouTube' })), true);
  const queue = await db.queue();
  assert.deepEqual(queue.map(item => item.source), ['TikTok', 'YouTube']);
  await db.finish(queue[0].id, 'played');
  assert.equal((await db.queue()).length, 1);
  assert.equal((await db.history())[0].status, 'played');
});
