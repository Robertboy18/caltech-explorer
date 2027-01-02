// Through the real Worker: texts and phone contents reach only their owners,
// and a tour's arrivals are counted on the room's own tick.
import { expect, test, vi, afterEach } from 'vitest'
import { lobby, enter, persist, attachment } from '../rooms/state.js'
import { CampusRoom } from '../rooms/worker.js'
import { protocol } from '../src/together/protocol.js'
import stops from '../src/gameplay/tours/stops.json'

vi.mock('../src/wayfinding/links.bin', async () => ({
  default: (await import('node:fs')).readFileSync('src/wayfinding/links.bin'),
}))
vi.mock('cloudflare:workers', () => ({
  DurableObject: class {
    constructor(ctx) {
      this.ctx = ctx
    }
  },
}))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function runtime(count) {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(1e9)
  const room = lobby(crypto.randomUUID())
  const sockets = Array.from({ length: count }, (_, i) => {
    const p = enter(room, room.key, null, Date.now(), !i)
    let saved = attachment(p)
    return {
      readyState: WebSocket.OPEN,
      messages: [],
      send(raw) {
        this.messages.push(JSON.parse(raw))
      },
      close() {},
      serializeAttachment(v) {
        saved = structuredClone(v)
      },
      deserializeAttachment() {
        return structuredClone(saved)
      },
    }
  })
  const data = new Map([['room', structuredClone(persist(room))]])
  const ctx = {
    getWebSockets: () => sockets,
    storage: {
      kv: {
        get: (k) => structuredClone(data.get(k)),
        put: (k, v) => data.set(k, structuredClone(v)),
        delete: (k) => data.delete(k),
      },
      setAlarm() {},
      deleteAlarm() {},
    },
  }
  const worker = new CampusRoom(ctx, {})
  const say = (i, msg) => worker.webSocketMessage(sockets[i], JSON.stringify(msg))
  const got = (i, type) => sockets[i].messages.filter((m) => m.type === type)
  return { worker, sockets, data, say, got }
}

test('contacts and texts reach only the two people concerned', () => {
  const { worker, say, got, data } = runtime(3)
  const [a, b] = worker.state.players.map((p) => p.id)
  say(0, { type: 'phone', action: 'invite', id: b })
  expect(got(0, 'phone').at(-1).contacts).toEqual([{ id: b, state: 'sent' }])
  expect(got(1, 'phone').at(-1).contacts).toEqual([{ id: a, state: 'asked' }])
  expect(got(2, 'phone')).toEqual([])
  say(1, { type: 'phone', action: 'accept', id: a })
  say(0, { type: 'phone', action: 'text', id: b, text: 'At the pond' })
  const sent = { type: 'text', from: a, to: b, text: 'At the pond' }
  expect(got(0, 'text')).toEqual([sent])
  expect(got(1, 'text')).toEqual([sent])
  expect(got(2, 'text')).toEqual([])
  expect(JSON.stringify(data.get('room'))).not.toContain('At the pond')
  say(1, { type: 'resync' })
  expect(got(1, 'phone').at(-1).contacts).toEqual([{ id: a, state: 'ok' }])
})

test('arrivals at a tour stop are counted and shared on the room tick', () => {
  const { worker, say, got } = runtime(2)
  say(0, { type: 'tour', action: 'create', stops: ['hall'] })
  say(1, { type: 'tour', action: 'join' })
  const [x, z] = stops.hall.at[0]
  worker.state.players[1].pose = { room: '', mode: 0, x, z, y: 1, yaw: 0, pitch: 0 }
  worker.tick()
  expect(got(0, 'state').at(-1).tour.here).toEqual([worker.state.players[1].id])
})

test('a text the room refuses is answered, to the sender alone', () => {
  const { worker, say, got } = runtime(2)
  const [a, b] = worker.state.players.map((p) => p.id)
  say(0, { type: 'phone', action: 'invite', id: b })
  say(1, { type: 'phone', action: 'accept', id: a })
  say(0, { type: 'phone', action: 'text', id: b, text: 'see www.example.com' })
  expect(got(0, 'notice').map((n) => n.text)).toEqual(['Your text was not sent. Wait a moment and try again.'])
  expect(got(1, 'notice')).toEqual([])
})

test('a contact request asked again too soon is answered too', () => {
  const { worker, say, got } = runtime(2)
  const [, b] = worker.state.players.map((p) => p.id)
  say(0, { type: 'phone', action: 'invite', id: b })
  say(0, { type: 'phone', action: 'remove', id: b })
  say(0, { type: 'phone', action: 'invite', id: b })
  expect(got(0, 'notice').map((n) => n.text)).toEqual(['Wait a moment before asking them again.'])
  expect(got(1, 'notice')).toEqual([])
})

// A second press of Add, before the row has repainted: the request did go.
test('a request pressed twice is not answered as if it were refused', () => {
  const { worker, say, got } = runtime(2)
  const [, b] = worker.state.players.map((p) => p.id)
  say(0, { type: 'phone', action: 'invite', id: b })
  say(0, { type: 'phone', action: 'invite', id: b })
  expect(got(0, 'notice')).toEqual([])
  expect(got(0, 'phone').at(-1).contacts).toEqual([{ id: b, state: 'sent' }])
})

test('phones switched off are not answered with a wait', () => {
  const { worker, say, got } = runtime(2)
  const [, b] = worker.state.players.map((p) => p.id)
  say(0, { type: 'phone', action: 'toggle', on: false })
  say(1, { type: 'phone', action: 'invite', id: worker.state.players[0].id })
  expect(got(1, 'notice')).toEqual([])
  expect(b).toBeDefined()
})

test('a station kept for a shoot-out is said to be, not blamed on position', () => {
  const { worker, say, got } = runtime(2)
  say(0, { type: 'race', action: 'create', course: 'hoops' })
  say(0, { type: 'race', action: 'start' })
  worker.state.players[1].pose = { room: '003', mode: 0, x: 0, z: 0, y: 0, yaw: 0, pitch: 0 }
  say(1, { type: 'activity', action: 'start', game: 'hoops' })
  expect(got(1, 'notice').map((n) => n.text)).toEqual(['The station is kept for the shoot-out.'])
})

test('a hand-over made while turning someone away still reaches the screens', () => {
  const { worker, say, got } = runtime(2)
  say(1, { type: 'race', action: 'create', course: 'dash' })
  say(0, { type: 'race', action: 'join' })
  const [a, b] = worker.state.players
  b.until = Date.now() + 30 * 60000 - 50000
  worker.sockets.delete(b.id)
  const before = got(0, 'state').length
  worker.catchUp(Date.now())
  expect(worker.state.race.host).toBe(a.id)
  expect(got(0, 'state').length).toBe(before + 1)
  worker.catchUp(Date.now())
  expect(got(0, 'state').length).toBe(before + 1)
})

test('a join turned away at the door still passes the news of a hand-over on', () => {
  const { worker, say, got } = runtime(2)
  say(1, { type: 'race', action: 'create', course: 'dash' })
  say(0, { type: 'race', action: 'join' })
  const [a, b] = worker.state.players
  b.until = Date.now() + 30 * 60000 - 50000
  worker.sockets.delete(b.id)
  worker.state.locked = true
  const before = got(0, 'state').length
  vi.stubGlobal('WebSocketPair', function () {
    return { 0: {}, 1: { accept() {}, close() {} } }
  })
  vi.stubGlobal('Response', class {})
  const offer = [protocol, 'join', worker.state.key].join(', ')
  worker.fetch({ url: 'http://room/', headers: { get: () => offer } })
  expect(worker.state.race.host).toBe(a.id)
  expect(got(0, 'state').length).toBe(before + 1)
})

// The station's screen ends a turn the room never gave it, as tidying up.
test('a refused end of a turn does not talk over the reason already given', () => {
  const { worker, say, got } = runtime(2)
  say(0, { type: 'race', action: 'create', course: 'hoops' })
  say(0, { type: 'race', action: 'start' })
  worker.state.players[1].pose = { room: '003', mode: 0, x: 0, z: 0, y: 0, yaw: 0, pitch: 0 }
  say(1, { type: 'activity', action: 'start', game: 'hoops' })
  const states = got(1, 'state').length
  say(1, { type: 'activity', action: 'end', game: 'hoops', start: null })
  expect(got(1, 'notice').map((n) => n.text)).toEqual(['The station is kept for the shoot-out.'])
  expect(got(1, 'state').length).toBe(states + 1)
})

// A snapshot sent for a block or a request would show when it happened.
test('what changes on a phone sends nobody the room again, and is still kept', () => {
  const { worker, say, got, data } = runtime(3)
  const [a, b] = worker.state.players.map((p) => p.id)
  const heard = (type) => [0, 1, 2].map((i) => got(i, type).length)
  // Each was sent the room once, as it woke.
  const before = heard('state')
  say(1, { type: 'phone', action: 'block', id: a, command: 7 })
  expect(heard('state')).toEqual(before)
  expect(heard('phone')).toEqual([0, 1, 0])
  expect(got(1, 'phone').at(-1).blocked).toEqual([a])
  expect(data.get('room').phone.blocks).toEqual([[b, a]])
  // The command is not taken twice after the room sleeps.
  expect(worker.sockets.get(b).deserializeAttachment().command).toBe(7)
  // A request from someone blocked reaches nobody else either.
  say(0, { type: 'phone', action: 'invite', id: b })
  expect(heard('state')).toEqual(before)
  expect(heard('phone')).toEqual([1, 1, 0])
})
