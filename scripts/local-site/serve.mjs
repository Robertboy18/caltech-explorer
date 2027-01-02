// Serve the published release at 127.0.0.1:4192 (PORT and LOCAL_SITE point a
// second copy elsewhere, for testing) and pass room traffic to the room server. `current` is a link that publishing swaps in one step, so a
// visitor never receives half of one release and half of another.
import { createServer, request } from 'node:http'
import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { connect } from 'node:net'
import { extname, join, sep } from 'node:path'

const port = Number(process.env.PORT || 4192),
  rooms = Number(process.env.ROOM_PORT || 4292)
const current = join(
  process.env.LOCAL_SITE || new URL('../../.cache/local-site', import.meta.url).pathname,
  'current',
)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
}
const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port])

// The room server only accepts its own address, as a same-origin gateway does.
function forwarded(headers) {
  const next = { ...headers, host: '127.0.0.1:' + rooms }
  if (next.origin) next.origin = 'http://127.0.0.1:' + rooms
  return next
}

async function file(pathname) {
  const root = await realpath(current)
  const path = join(root, decodeURIComponent(pathname))
  if (path !== root && !path.startsWith(root + sep)) return
  let info = await stat(path)
  if (info.isDirectory()) return file(pathname.replace(/\/?$/, '/index.html'))
  return { path, info }
}

const server = createServer(async (req, res) => {
  if (!hosts.has(req.headers.host)) return res.writeHead(403).end()
  let url
  try {
    url = new URL(req.url, 'http://' + req.headers.host)
  } catch {
    return res.writeHead(400).end()
  }
  if (url.pathname.startsWith('/_room/')) {
    const upstream = request(
      { port: rooms, host: '127.0.0.1', method: req.method, path: req.url, headers: forwarded(req.headers) },
      (answer) => {
        res.writeHead(answer.statusCode, answer.headers)
        answer.pipe(res)
      },
    )
    upstream.on('error', () => res.writeHead(502).end())
    return req.pipe(upstream)
  }
  try {
    const found = await file(url.pathname)
    if (!found) return res.writeHead(404).end()
    const etag = '"' + found.info.size + '-' + Math.round(found.info.mtimeMs) + '"'
    const headers = {
      'Content-Type': types[extname(found.path)] ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ETag: etag,
    }
    if (req.headers['if-none-match'] === etag) return res.writeHead(304, headers).end()
    res.writeHead(200, { ...headers, 'Content-Length': found.info.size })
    if (req.method === 'HEAD') return res.end()
    createReadStream(found.path).pipe(res)
  } catch {
    res.writeHead(404).end()
  }
})

server.on('upgrade', (req, socket, head) => {
  const origin = 'http://' + req.headers.host
  if (!hosts.has(req.headers.host) || req.headers.origin !== origin || !req.url.startsWith('/_room/'))
    return socket.destroy()
  const upstream = connect(rooms, '127.0.0.1', () => {
    const headers = Object.entries(forwarded(req.headers))
      .map(([name, value]) => name + ': ' + value)
      .join('\r\n')
    upstream.write(req.method + ' ' + req.url + ' HTTP/1.1\r\n' + headers + '\r\n\r\n')
    upstream.write(head)
    socket.pipe(upstream).pipe(socket)
  })
  upstream.on('error', () => socket.destroy())
  socket.on('error', () => upstream.destroy())
})

server.listen(port, '127.0.0.1', () => console.log('Local site on http://127.0.0.1:' + port + '/'))
