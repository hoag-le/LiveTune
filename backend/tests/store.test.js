import test from 'node:test';
import assert from 'node:assert/strict';
import { InputError, parseRequest, songs } from '../src/catalog.js';
import { openStore } from '../src/database.js';
import { createPlayer } from '../src/player.js';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const event = { source: 'TikTok', eventId: 'evt1', viewer: 'Hà', comment: '!p mua dau mua' };

test('five playable samples and Vietnamese command matching', () => {
  assert.equal(songs.length, 5);
  for (const song of songs) {
    assert.ok(statSync('public/audio/' + song.id + '.mp3').size > 1000);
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

test('chat matches the active catalog and gives usable errors for invalid or ambiguous requests', () => {
  const library = [{ id: 'song-1', title: 'Đà Lạt' }];
  const alias = { ...event, comment: '!p da lat' };
  assert.equal(parseRequest(alias, library).songId, 'song-1');
  assert.throws(() => parseRequest(event, library), /Không tìm/);
  assert.throws(() => parseRequest({ ...event, comment: 'hi' }, library), /!p Đà Lạt/);
  assert.throws(() => parseRequest({ ...event, comment: 'hi' }, []), InputError);
  library.push({ id: 'song-2', title: 'Da Lat' });
  assert.throws(() => parseRequest(alias, library), /trùng tên/);
  assert.equal(parseRequest({ ...event, comment: '!p Da Lat' }, library).songId, 'song-2');
});

test('Studio can select a specific track by ID and cannot bypass the active catalog', () => {
  const library = [{ id: 'one', title: 'Song' }, { id: 'two', title: 'Song' }];
  const direct = { source: 'Studio', viewer: 'An', eventId: '1', songId: 'two' };
  assert.equal(parseRequest(direct, library).songId, 'two');
  assert.throws(() => parseRequest({ ...direct, songId: 'unknown' }, library), InputError);
  assert.throws(() => parseRequest({ ...direct, source: 'TikTok' }, library), InputError);
  assert.throws(() => parseRequest({ ...direct, comment: '!p Song' }, library), InputError);
});

test('a delayed pause cannot move past the end of a track', async t => {
  let now = 0;
  const store = { queue: () => [{ id: 1, songId: songs[0].id }], history: () => [] };
  const player = await createPlayer(store, () => {}, () => now);
  t.after(player.stop);
  await player.control({ action: 'play', id: 1 });
  now = songs[0].duration * 1000 + 500;
  await player.control({ action: 'pause', id: 1 });
  assert.equal(player.snapshot().position, songs[0].duration);
});

test('the player filters unavailable songs on startup and after a request', async t => {
  const old = { id: 1, songId: 'missing' };
  const current = { id: 2, songId: songs[1].id };
  const store = {
    queue: () => [old, current],
    history: () => [current, old],
    add: () => true,
  };
  const player = await createPlayer(store, () => {});
  t.after(player.stop);
  assert.deepEqual(player.snapshot().queue, [current]);
  assert.deepEqual(player.snapshot().history, [current]);
  await player.control({ action: 'play', id: current.id });
  await player.request(event);
  assert.deepEqual(player.snapshot().queue, [current]);
  assert.equal(player.snapshot().playing, true);
});

test('catalog import includes full batches and the final partial batch', async t => {
  const library = Array.from({ length: 401 }, (_, i) => ({ ...songs[0], id: 'track-' + i }));
  const db = await openStore({ filename: ':memory:', songs: library });
  t.after(db.close);
  for (const { id } of library) {
    assert.equal(await db.add({ ...event, eventId: id, songId: id }), true);
  }
  assert.equal((await db.queue()).length, library.length);
});

test('switching catalogs retains matching history before the limit and refreshes metadata', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'livetune-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filename = join(dir, 'music.db');
  const track = { id: 'local', title: 'Song', genre: 'MP3', duration: 10 };
  const original = await openStore({ filename, songs: [track, songs[0]] });
  try {
    for (let i = 0; i <= 50; i++) {
      await original.add({ ...event, eventId: String(i), songId: i ? songs[0].id : track.id });
      await original.finish((await original.queue())[0].id, 'played');
    }
    await original.add({ ...event, eventId: 'old', songId: songs[0].id });
  } finally {
    await original.close();
  }
  const updated = { ...track, genre: 'Hà', duration: 12 };
  const db = await openStore({ filename, songs: [updated] });
  try {
    const player = await createPlayer(db, () => {});
    t.after(player.stop);
    assert.deepEqual(player.snapshot().queue, []);
    assert.deepEqual(player.snapshot().history.map(row => row.songId), [track.id]);
    await player.request({ ...event, comment: '!p Song', play: true });
    assert.equal(player.snapshot().playing, true);
    assert.deepEqual(player.snapshot().queue.map(row => row.songId), [track.id]);
  } finally {
    await db.close();
  }
  const reader = new DatabaseSync(filename, { readOnly: true });
  try {
    assert.deepEqual({ ...reader.prepare('SELECT * FROM songs WHERE id=?').get(track.id) }, updated);
  } finally {
    reader.close();
  }
});
