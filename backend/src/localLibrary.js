import { execFile } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';

const run = promisify(execFile);

async function probeFile(path) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration:format_tags=artist',
    '-of', 'json', path,
  ], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  return JSON.parse(stdout).format;
}

// Keep the database and chat limits without splitting a surrogate pair.
function label(text, limit) {
  const clipped = text.normalize().trim().slice(0, limit);
  return (clipped.isWellFormed() ? clipped : clipped.slice(0, -1)).trimEnd();
}

export async function localLibrary(directory, probe = probeFile) {
  const entries = await readdir(directory, { withFileTypes: true });
  const names = entries.filter(file => file.isFile() && !file.name.startsWith('.') && /\.mp3$/i.test(file.name))
    .map(file => file.name).sort();
  const files = new Map();
  const songs = [];
  async function inspect(name) {
    const path = resolve(directory, name);
    try {
      const format = await probe(path);
      const duration = Number(format?.duration);
      const title = label(name.slice(0, -4).replace(/^(.+) \[\1\]$/, '$1'), 100);
      if (!title || !Number.isFinite(duration) || duration <= 0) throw new Error('Invalid metadata');
      const genre = label(format.tags?.artist ?? '', 50) || 'MP3';
      const id = createHash('sha256').update(name).digest('hex').slice(0, 20);
      return { path, song: { id, title, genre, duration } };
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error('Không tìm thấy ffprobe. Hãy cài FFmpeg và thêm ffprobe vào PATH để dùng MUSIC_DIR.');
      }
      console.warn('Bỏ qua tệp MP3 không đọc được hoặc thiếu thông tin:', name);
    }
  }

  // Limit concurrent ffprobe processes and keep filename order.
  const batchSize = 4;
  for (let i = 0; i < names.length; i += batchSize) {
    const batch = await Promise.all(names.slice(i, i + batchSize).map(inspect));
    for (const entry of batch) {
      if (!entry) continue;
      files.set(entry.song.id, entry.path);
      songs.push(entry.song);
    }
  }
  if (!songs.length) throw new Error('Không tìm thấy nhạc MP3 trong MUSIC_DIR.');
  return { songs, files };
}
