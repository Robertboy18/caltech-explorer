// The match in the real Worker: who gets frames, what is written to storage,
// and a tick loop that outlives its errors.
import { afterEach, expect, test, vi } from 'vitest'
import { lobby, enter, persist, attachment } from '../rooms/state.js'
import { CampusRoom } from '../rooms/worker.js'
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
  vi.restoreAllMocks()
})

function runtime(count) {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(1e9)
  const room = lobby(crypto.randomUUID())
  const sockets = Array.from({ length: count }, (_, i) => {
    let saved = attachment(enter(room, room.key, null, Date.now(), !i))
    return {
      readyState: WebSocket.OPEN,
      messages: [],
      send(raw) {
        this.messages.push(JSON.parse(raw))
      },
      close() {
        this.readyState = WebSocket.CLOSED
      },
      serializeAttachment(v) {
        saved = structuredClone(v)
      },
      deserializeAttachment() {
        return structuredClone(saved)
      },
    }
  })
  const data = new Map([['room', structuredClone(persist(room))]])
  const writes = { count: 0 }
  const ctx = {
    getWebSockets: () => sockets.filter((s) => s.readyState === WebSocket.OPEN),
    storage: {
      kv: {
        get: (k) => structuredClone(data.get(k)),
        put: (k, v) => {
          writes.count++
          data.set(k, structuredClone(v))
        },
        delete: (k) => data.delete(k),
      },
      setAlarm: () => {},
      deleteAlarm: () => {},
    },
  }
  const w = new CampusRoom(ctx, {})
  // Everyone stands on the centre spot of North Field.
  for (const p of w.state.players)
    p.pose = { room: '', x: -99.4, z: 333.3, y: 1, yaw: 0, pitch: 0, mode: 0 }
  const send = (i, action, more = {}) =>
    w.webSocketMessage(sockets[i], JSON.stringify({ type: 'match', action, ...more }))
  const got = (i, type) => sockets[i].messages.filter((m) => m.type === type)
  const clear = () => sockets.forEach((ws) => (ws.messages.length = 0))
  return { w, sockets, send, got, clear, writes, data }
}
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }

test('frames reach only watchers and are never written to storage', () => {
  const { w, send, got, clear, writes, data } = runtime(2)
  send(0, 'watch')
  send(0, 'create', settings)
  expect(got(1, 'world').at(-1).changes.football.phase).toBe('lobby')
  send(0, 'start')
  vi.advanceTimersByTime(4000)
  clear()
  w.lastCheckpoint = Date.now()
  writes.count = 0
  const revision = w.state.revision
  vi.advanceTimersByTime(2000)
  expect(got(0, 'match').length).toBeGreaterThanOrEqual(16)
  expect(got(1, 'match')).toEqual([])
  expect(got(0, 'world')).toEqual([])
  expect(writes.count).toBe(0)
  expect(w.state.revision).toBe(revision)
  // The live state still rides the ordinary 5 s checkpoint.
  vi.advanceTimersByTime(4000)
  expect(data.get('room').match.id).toBe(w.state.world.football.id)
})

test('a match act publishes nothing', () => {
  const { w, send, got, clear, writes } = runtime(1)
  send(0, 'watch')
  send(0, 'create', settings)
  vi.advanceTimersByTime(200)
  clear()
  w.lastCheckpoint = Date.now()
  writes.count = 0
  send(0, 'act', { kind: 'call', n: 1, at: w.state.match.tick, yaw: 0, power: 0 })
  expect(writes.count).toBe(0)
  expect(got(0, 'world')).toEqual([])
  vi.advanceTimersByTime(50)
  const slot = w.state.match.players.findIndex((p) => p.human === String(w.state.players[0].id))
  expect(got(0, 'match').at(-1).ack[slot]).toBe(1)
})

test('a tick that throws ends the match, is logged, and the loop carries on', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { w, send, got, clear } = runtime(1)
  send(0, 'watch')
  send(0, 'create', settings)
  vi.advanceTimersByTime(200)
  w.state.match = { ...w.state.match, players: null }
  clear()
  vi.advanceTimersByTime(100)
  expect(log).toHaveBeenCalledTimes(1)
  expect(w.state.match).toBeNull()
  expect(got(0, 'world').at(-1).changes.football).toBeNull()
  expect(w.timer).toBeTruthy()
  vi.advanceTimersByTime(11000)
  send(0, 'create', settings)
  clear()
  vi.advanceTimersByTime(500)
  expect(got(0, 'match').length).toBeGreaterThan(0)
})

test('any error in the loop still schedules the next tick', () => {
  const { w, send } = runtime(1)
  send(0, 'create', settings)
  vi.spyOn(w, 'sendMatch').mockImplementationOnce(() => {
    throw Error('send failed')
  })
  send(0, 'watch')
  expect(() => vi.advanceTimersByTime(50)).toThrow('send failed')
  expect(w.timer).toBeTruthy()
})

test('joining says the room has soccer', () => {
  const { w } = runtime(1)
  const server = { send: vi.fn(), serializeAttachment() {}, readyState: WebSocket.OPEN }
  vi.stubGlobal('WebSocketPair', function () {
    return { 0: {}, 1: server }
  })
  vi.stubGlobal('Response', class {})
  w.ctx.acceptWebSocket = () => {}
  const header = 'campus-room-v2, join, ' + w.state.key
  w.fetch({ url: 'http://room/', headers: { get: () => header } })
  expect(JSON.parse(server.send.mock.calls[0][0])).toMatchObject({ type: 'joined', football: 1 })
  vi.unstubAllGlobals()
})

test('a dropped link publishes the roster and stops watching', () => {
  const { w, sockets, send, got } = runtime(2)
  send(1, 'watch')
  send(1, 'create', settings)
  w.webSocketClose(sockets[1], 4010)
  expect(got(0, 'state').at(-1).world.football.roster).toEqual([])
  expect(w.state.players[1].watch).toBeUndefined()
})
