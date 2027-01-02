import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'

const home = mkdtempSync(join(tmpdir(), 'local-site-'))
const free = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
let server, port

// Send the bytes as written: an HTTP client would tidy the path first.
const raw = (path) =>
  new Promise((resolve, reject) => {
    let answer = ''
    const socket = connect(port, '127.0.0.1', () =>
      socket.write(`GET ${path} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: close\r\n\r\n`),
    )
    socket.on('data', (chunk) => (answer += chunk))
    socket.on('error', reject)
    socket.on('close', () => resolve(answer.split('\r\n')[0]))
  })

beforeAll(async () => {
  mkdirSync(join(home, 'current'))
  writeFileSync(join(home, 'current', 'index.html'), '<!doctype html>ok')
  port = await free()
  server = spawn(process.execPath, ['scripts/local-site/serve.mjs'], {
    env: { ...process.env, LOCAL_SITE: home, PORT: String(port), ROOM_PORT: String(await free()) },
    stdio: 'ignore',
  })
  for (let i = 0; i < 100; i++) {
    if (await raw('/').catch(() => '')) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}, 20000)

afterAll(() => {
  server.kill()
  rmSync(home, { recursive: true, force: true })
})

test('a path that cannot be parsed is refused and the preview keeps serving', async () => {
  expect(await raw('//[')).toContain('400')
  expect(await raw('/')).toContain('200')
})
