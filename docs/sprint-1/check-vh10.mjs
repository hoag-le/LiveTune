import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../../', import.meta.url))
const project = 'lt-qa-' + randomUUID()
// Keep the running development servers on their original ports.
const config = readFileSync(new URL('../../docker-compose.yml', import.meta.url), 'utf8')
  .replace('127.0.0.1:3001:3001', '127.0.0.1:39151:3001')
  .replace('127.0.0.1:5173:80', '127.0.0.1:39152:80')
assert.match(config, /127\.0\.0\.1:39151:3001/)
assert.match(config, /127\.0\.0\.1:39152:80/)
const compose = (...args) => execFileSync('docker', ['compose', '-f', '-', '-p', project, ...args],
  { cwd, input: config, stdio: ['pipe', 'inherit', 'inherit'] })
const origin = 'http://127.0.0.1:39152'
async function get(path, options) {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(5000), ...options })
  assert.ok(response.ok, path + ' HTTP ' + response.status)
  return response
}
async function ready() {
  for (let i = 0; i < 30; i++) {
    try {
      const health = await (await get('/api/health')).json()
      if (health.ok && health.database === 'sqlite') {
        console.log('GET /api/health', health)
        return
      }
    } catch { /* Nginx or backend starting */ }
    await delay(1000)
  }
  throw Error('Không nhận được phản hồi SQLite qua Nginx')
}
async function socketState() {
  const ws = new WebSocket(origin.replace('http:', 'ws:') + '/socket.io/?EIO=4&transport=websocket')
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Socket.IO timeout')), 6000)
      ws.onclose = () => { clearTimeout(timer); reject(Error('Socket closed')) }
      ws.onerror = () => reject(Error('WebSocket error'))
      ws.onmessage = ({ data }) => {
        if (data.startsWith('0')) ws.send('40')
        if (data.startsWith('42["state",')) resolve(JSON.parse(data.slice(2))[1])
      }
    })
  } finally { ws.close() }
}
console.log(new Date().toISOString(), project, origin)
compose('version')
compose('config', '--quiet')
console.log('Compose config OK')
execFileSync('docker', ['version', '--format', '{{.Server.Version}} {{.Server.Os}}'], { stdio: 'inherit', timeout: 30000 })
try {
  compose('up', '--build', '-d')
  await ready()
  const home = await get('/')
  assert.match(home.headers.get('server') ?? '', /nginx/i)
  assert.match(await home.text(), /id="root"/)
  console.log('GET /', home.status, home.headers.get('server'))
  const { songs, queue } = await socketState()
  assert.equal(queue.length, 0)
  console.log('Socket.IO state', songs.length, 'songs, empty queue')
  const mp3 = await get('/audio/' + songs[0].id + '.mp3')
  assert.match(mp3.headers.get('content-type'), /^audio\//)
  const bytes = (await mp3.arrayBuffer()).byteLength
  assert.ok(bytes > 0)
  console.log('MP3', mp3.status, bytes, 'bytes')
  const viewer = project.slice(0, 38)
  const result = await get('/api/requests', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ eventId: randomUUID(), source: 'Studio', viewer, songId: songs[0].id })
  })
  assert.equal(result.status, 201)
  console.log('POST /api/requests', result.status, viewer)
  compose('down')
  compose('up', '-d')
  await ready()
  const restored = (await socketState()).queue
  assert.equal(restored.length, 1)
  assert.equal(restored[0].viewer, viewer)
  assert.equal(restored[0].songId, songs[0].id)
  console.log('Restored after down/up', restored[0].viewer, restored[0].songId)
} finally {
  compose('down', '--volumes')
}
console.log('VH10 PASS • UI, API, MP3, Socket.IO, SQLite volume')
