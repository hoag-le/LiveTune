import { InputError, parseRequest, songs as defaultSongs } from './catalog.js';

// One local channel. Only the server advances the queue, even with several tabs.
export async function createPlayer(store, publish, now = Date.now) {
  const { songs = defaultSongs } = store;
  const tracks = new Map(songs.map(song => [song.id, song]));
  const available = entry => tracks.has(entry.songId);
  let queue = (await store.queue()).filter(available);
  let history = (await store.history()).filter(available);
  let offset = 0;
  let started = null;
  let timer;
  let pending = Promise.resolve();

  function elapsed() {
    return offset + (started === null ? 0 : (now() - started) / 1000);
  }

  function snapshot() {
    return { queue, history, songs, playing: started !== null, position: elapsed() };
  }

  function duration() {
    return tracks.get(queue[0].songId).duration;
  }

  function schedule() {
    clearTimeout(timer);
    if (started === null) return;
    const id = queue[0].id;
    timer = setTimeout(() => {
      run(async () => {
        if (id === queue[0]?.id && started !== null && elapsed() >= duration()) {
          await advance('played');
        }
      }).catch(error => console.error('Không thể chuyển bài', error.message));
    }, Math.max(10, (duration() - elapsed()) * 1000));
    timer.unref();
  }

  // Serialize writes so simultaneous requests and skips cannot race across awaits.
  function run(job) {
    const next = pending.then(async () => {
      const result = await job();
      schedule();
      publish(snapshot());
      return result;
    });
    pending = next.catch(() => {});
    return next;
  }

  async function advance(status) {
    const item = queue[0];
    await store.finish(item.id, status);
    queue = queue.slice(1);
    history = [{ ...item, status, endedAt: now() }, ...history].slice(0, 50);
    offset = 0;
    started = started !== null && queue.length ? now() : null;
  }

  function request(body) {
    return run(async () => {
      const added = await store.add(parseRequest(body, songs));
      if (added) {
        const empty = !queue.length;
        queue = (await store.queue()).filter(available);
        if (empty && body.play === true) started = now();
      }
      return { added };
    });
  }

  function control({ action, id, position } = {}) {
    return run(async () => {
      if (!queue.length || queue[0].id !== id) throw new InputError('Bài hiện tại đã thay đổi.');
      switch (action) {
        case 'play':
          started ??= now();
          break;
        case 'pause':
          offset = Math.min(elapsed(), duration());
          started = null;
          break;
        case 'seek':
          if (!Number.isFinite(position) || position < 0 || position >= duration()) {
            throw new InputError('Vị trí phát không hợp lệ.');
          }
          offset = position;
          if (started !== null) started = now();
          break;
        case 'skip':
          await advance('skipped');
          break;
        default:
          throw new InputError('Lệnh điều khiển không hợp lệ.');
      }
      return { ok: true };
    });
  }

  return { snapshot, request, control, stop: () => clearTimeout(timer) };
}
