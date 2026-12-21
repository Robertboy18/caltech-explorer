import { expect, test, vi } from 'vitest'
import cloud from '../rooms/cloud.js'
import gateway from '../rooms/practice/gateway.js'
import { serveRoom } from '../rooms/entry.js'
import { protocol } from '../src/together/protocol.js'

vi.mock('../rooms/worker.js', () => ({ CampusRoom: class {} }))

const origin = 'http://127.0.0.1:4202'
const room = crypto.randomUUID()
const credentials = [protocol, 'create', crypto.randomUUID()].join(', ')
const env = {
  PRACTICE_GATE: 'test-only',
  PRACTICE_HOST: 'caltech-world-rooms-practice.example.workers.dev',
}
function request(path = '/_room/' + room, headers = {}) {
  return new Request(origin + path, {
    headers: {
      Origin: origin,
      Upgrade: 'websocket',
      'Sec-WebSocket-Protocol': credentials,
      Cookie: 'unrelated=true',
      ...headers,
    },
  })
}
test('the local practice gateway sends only the handshake to the designated Worker', async () => {
  const response = new Response()
  const send = vi.fn(() => response)
  vi.stubGlobal('fetch', send)
  try {
    expect(await gateway.fetch(request(), env)).toBe(response)
    expect(send).toHaveBeenCalledWith('https://' + env.PRACTICE_HOST + '/_room/' + room, {
      redirect: 'manual',
      headers: {
        Authorization: 'Bearer test-only',
        Upgrade: 'websocket',
        'Sec-WebSocket-Protocol': credentials,
      },
    })
    for (const req of [
      request('/'),
      request('/_room/invalid'),
      request('/_room/' + room + '?guest=true'),
      request(undefined, { Origin: 'https://example.org' }),
      request(undefined, { Upgrade: 'http' }),
    ]) {
      expect((await gateway.fetch(req, env)).status).toBe(403)
    }
    for (const bad of [{ PRACTICE_GATE: '' }, { PRACTICE_HOST: 'example.org' }]) {
      expect((await gateway.fetch(request(), { ...env, ...bad })).status).toBe(503)
    }
    expect(send).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('each accepted path routes to its own named Durable Object', async () => {
  const getByName = vi.fn((name) => ({ fetch: () => new Response(name) }))
  const bindings = { ROOMS: { getByName } }
  for (const id of [room, crypto.randomUUID(), room]) {
    const response = await serveRoom(request('/_room/' + id), bindings)
    expect(await response.text()).toBe(id)
  }
  expect(serveRoom(request('/_room/' + room + '/'), bindings).status).toBe(404)
  expect(getByName).toHaveBeenCalledTimes(3)
})

test('practice rooms require a configured gateway and keep its key out of the object', async () => {
  const receive = vi.fn(() => new Response())
  const getByName = vi.fn(() => ({ fetch: receive }))
  const bindings = { ...env, ROOMS: { getByName } }
  const signed = request(undefined, { Authorization: 'Bearer ' + env.PRACTICE_GATE })
  expect(cloud.fetch(request(), bindings).status).toBe(403)
  expect(cloud.fetch(signed, { ...bindings, PRACTICE_GATE: undefined }).status).toBe(403)
  expect(getByName).not.toHaveBeenCalled()
  expect(cloud.fetch(signed, bindings).status).toBe(200)
  expect(receive.mock.calls[0][0].headers.has('Authorization')).toBe(false)
  expect(receive.mock.calls[0][0].headers.get('Sec-WebSocket-Protocol')).toBe(credentials)
})
