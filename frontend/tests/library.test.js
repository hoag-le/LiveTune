import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const { Player } = await vite.ssrLoadModule('/src/Player.jsx');
const { Library, Requests } = await vite.ssrLoadModule('/src/Requests.jsx');

function render(component, songs, queue = []) {
  const state = { songs, queue, history: [], position: 0, playing: false };
  return renderToStaticMarkup(createElement(component, { state }));
}

test('seeking is disabled only when no positive 0.1s step fits before the end', () => {
  for (const duration of [0.05, 0.1, 0.11, 12]) {
    const html = render(Player, [{ id: 'clip', title: 'Clip', duration }], [{ id: 1, songId: 'clip' }]);
    const slider = html.match(/<input[^>]*aria-label="Tua bài"[^>]*>/)[0];
    const max = Number(slider.match(/max="([^"]+)"/)[1]);
    assert.ok(max >= 0 && max < duration && max + 0.1 >= duration);
    assert.equal(slider.includes('disabled'), duration <= 0.1);
  }
});

test('a custom catalog renders non-hex IDs, chat example and lightweight thumbnails', () => {
  const songs = [{ id: 'song-1', title: 'Đà Lạt', genre: 'Hà', duration: 12 }];
  assert.match(render(Player, songs), /\/audio\/song-1\.mp3/);
  assert.match(render(Requests, songs), /!p Đà Lạt/);
  const library = render(Library, songs);
  assert.match(library, /Thêm Đà Lạt/);
  assert.doesNotMatch(library, /feTurbulence/);
});

test('an empty catalog has no audio source or chat command', () => {
  assert.match(render(Library, []), /Thư viện chưa có bài hát/);
  assert.doesNotMatch(render(Player, []), /<audio/);
  assert.doesNotMatch(render(Requests, []), /<form/);
});
