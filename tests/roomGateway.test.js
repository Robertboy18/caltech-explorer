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

test('only the production hosts probe for a compatible online room service', async () => {
  const { siteAvailable } = await import('../src/together/availability.js')
  const send = vi.fn(() => Response.json({ service: 'campus-rooms', protocol }))
  vi.stubGlobal('fetch', send)
  try {
    for (const url of [origin, 'https://robertboy18.github.io', 'https://preview.caltech-world.pages.dev', 'http://caltech.world'])
      expect(await siteAvailable(url)).toBe(false)
    expect(send).not.toHaveBeenCalled()
    for (const url of ['https://caltech.world', 'https://www.caltech.world', 'https://caltech-world.pages.dev'])
      expect(await siteAvailable(url)).toBe(true)
    expect(send).toHaveBeenCalledWith('/_room/status', expect.objectContaining({ credentials: 'omit', redirect: 'error' }))
    for (const response of [
      new Response('<html>Fallback</html>'),
      Response.json({ service: 'campus-practice', protocol }),
      Response.json({ service: 'campus-rooms', protocol: 'old' }),
      new Response(null, { status: 503 }),
    ]) {
      send.mockResolvedValueOnce(response)
      expect(await siteAvailable('https://caltech.world')).toBe(false)
    }
    send.mockRejectedValueOnce(Error('offline'))
    expect(await siteAvailable('https://caltech.world')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('Pages forwards same-origin upgrades only to a dedicated site binding', async () => {
  const { onRequestGet } = await import('../functions/_room/[id].js')
  const site = 'https://caltech.world'
  const send = vi.fn(() => new Response())
  const getByName = vi.fn(() => ({ fetch: send }))
  const bindings = { SITE_ROOMS: { getByName } }
  const visit = (url, env = bindings, from = site) =>
    onRequestGet({ request: new Request(url, { headers: request(undefined, { Origin: from }).headers }), env })
  const url = site + '/_room/' + room
  expect((await visit(url, { ROOMS: { getByName } })).status).toBe(404)
  expect((await visit(url, bindings, 'https://robertboy18.github.io')).status).toBe(403)
  expect((await visit('https://robertboy18.github.io/_room/' + room)).status).toBe(404)
  expect((await visit(url + '?extra=true')).status).toBe(404)
  expect(getByName).not.toHaveBeenCalled()
  expect((await visit(site + '/_room/status')).status).toBe(200)
  expect(getByName).toHaveBeenCalledWith('status')
  expect((await visit(url)).status).toBe(200)
  expect(getByName).toHaveBeenLastCalledWith(room)
  expect(send).toHaveBeenLastCalledWith(url, {
    headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': credentials },
  })
})

test('a transient status failure recovers in the same tab without duplicate probes', async () => {
  const { waitForRooms } = await import('../src/together/availability.js')
  const events = new EventTarget()
  const ready = () => Response.json({ service: 'campus-rooms', protocol })
  const send = vi.fn(ready).mockRejectedValueOnce(Error('timeout')).mockResolvedValueOnce(new Response(null, {status: 503}))
  vi.stubGlobal('fetch', send)
  vi.useFakeTimers()
  try {
    const result = waitForRooms('https://caltech.world', events)
    await vi.advanceTimersByTimeAsync(2000)
    expect(send).toHaveBeenCalledTimes(2)
    events.dispatchEvent(new Event('online'))
    events.dispatchEvent(new Event('online'))
    await expect(result).resolves.toBe(true)
    events.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(120000)
    expect(send).toHaveBeenCalledTimes(3)
    await expect(waitForRooms('https://robertboy18.github.io', events)).resolves.toBe(false)
    expect(send).toHaveBeenCalledTimes(3)
    send.mockResolvedValueOnce(new Response(null, { status: 404 }))
    await expect(waitForRooms('https://caltech.world', events)).resolves.toBe(false)
    events.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(120000)
    expect(send).toHaveBeenCalledTimes(4)
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

test('a busy creation gate never blocks joining an existing room', async () => {
  const { onRequestGet } = await import('../functions/_room/[id].js')
  const site = 'https://caltech.world'
  const fetch = vi.fn(() => new Response())
  const gate = vi.fn(() => new Response(null, { status: 429 }))
  const getByName = vi.fn(name => ({ fetch: name === 'admission' ? gate : fetch }))
  const visit = (header) => onRequestGet({
    env: { SITE_ROOMS: { getByName } },
    request: new Request(site + '/_room/' + room, {
      headers: { Origin: site, Upgrade: 'websocket', 'Sec-WebSocket-Protocol': header },
    }),
  })
  expect((await visit(protocol + ', create')).status).toBe(403)
  expect(getByName).not.toHaveBeenCalled()
  expect((await visit(credentials)).status).toBe(429)
  expect(fetch).not.toHaveBeenCalled()
  expect((await visit(credentials.replace('create', 'join'))).status).toBe(200)
  expect(gate).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledTimes(1)
})
