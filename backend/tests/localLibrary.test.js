import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { localLibrary } from '../src/localLibrary.js';

function directory(t, names = []) {
  const dir = mkdtempSync(join(tmpdir(), 'livetune-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of names) writeFileSync(join(dir, name), '');
  return dir;
}

test('only visible, readable MP3 files with a valid duration enter the catalog', async t => {
  const dir = directory(t, ['A [A].mp3', 'B.MP3', '._A.mp3', 'C.wav', 'broken.mp3', 'missing.mp3', 'zero.mp3']);
  mkdirSync(join(dir, 'folder.mp3'));
  const warn = t.mock.method(console, 'warn', () => {});
  const { songs, files } = await localLibrary(dir, async path => {
    switch (basename(path)) {
      case 'A [A].mp3': return { duration: '1.5', tags: { artist: ' Hà ' } };
      case 'B.MP3': return { duration: '2' };
      case 'broken.mp3': throw new Error('invalid data');
      case 'missing.mp3': return undefined;
      case 'zero.mp3': return { duration: '0' };
      default: return { duration: '3' };
    }
  });
  assert.deepEqual(songs.map(({ title, genre, duration }) => [title, genre, duration]),
    [['A', 'Hà', 1.5], ['B', 'MP3', 2]]);
  assert.deepEqual([...files.keys()], songs.map(song => song.id));
  assert.equal(warn.mock.callCount(), 3);
});

test('file names and artist tags fit existing columns without broken Unicode', async t => {
  const title = 'x'.repeat(99) + '🎵' + 'y'.repeat(60);
  const dir = directory(t, [title + '.mp3']);
  const { songs: [song] } = await localLibrary(dir, async () => ({
    duration: '4', tags: { artist: 'Đ'.repeat(51) },
  }));
  assert.equal(song.title, 'x'.repeat(99));
  assert.equal(song.genre, 'Đ'.repeat(50));
});

test('empty directory and missing ffprobe have distinct setup errors', async t => {
  const dir = directory(t);
  await assert.rejects(localLibrary(dir), /Không tìm thấy nhạc MP3/);
  writeFileSync(join(dir, 'song.mp3'), '');
  await assert.rejects(localLibrary(dir, async () => {
    throw Object.assign(new Error('spawn ffprobe'), { code: 'ENOENT' });
  }), /ffprobe.*PATH/);
});
