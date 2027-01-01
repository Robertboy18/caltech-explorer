import { expect, test, vi, afterEach } from 'vitest'
import { performance } from 'node:perf_hooks'
import { lobby, enter, persist, attachment, grace, hold } from '../rooms/state.js'
import { CampusRoom } from '../rooms/worker.js'
import { retention } from '../rooms/lifetime.js'
import { ground } from '../rooms/playfield.js'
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
afterEach(() => vi.useRealTimers())

// Simulate the public Durable Object lifecycle using the real Worker and
// structured copies at each persistence boundary. No cloud credentials.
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
      close(code) {
        this.code = code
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
  const ctx = {
    getWebSockets: () => sockets.filter((s) => s.readyState === WebSocket.OPEN),
    storage: {
      kv: {
        get: (k) => structuredClone(data.get(k)),
        put: (k, v) => data.set(k, structuredClone(v)),
        delete: (k) => data.delete(k),
      },
      setAlarm: (t) => {
        ctx.deadline = t
      },
      deleteAlarm: () => {
        ctx.deadline = null
      },
    },
  }
  const boot = () => {
    // Clearing fake timers also resets Vitest's clock to the installation date.
    const now = Date.now()
    vi.clearAllTimers()
    vi.setSystemTime(now)
    return new CampusRoom(ctx, {})
  }
  return { sockets, ctx, data, boot }
}
test('the worker rehydrates live cart occupants and discards stale claims on process loss', () => {
  const { sockets, boot, ctx, data } = runtime(2)
  const w = boot()
  const { x, z } = w.state.carts[0]
  for (const p of w.state.players) p.pose = { room: '', x, z, y: 1, mode: 0, yaw: 0, pitch: 0 }
  const claim = (i, seat) =>
    w.webSocketMessage(sockets[i], JSON.stringify({ type: 'board', seat, index: 0 }))
  claim(0, 'driver')
  claim(1, 'driver')
  claim(1, 'passenger')
  const restored = boot()
  expect(restored.state.carts[0]).toMatchObject({ driver: 1, passenger: 2 })
  expect(restored.sockets.size).toBe(2)
  sockets.forEach((s) => s.close(1006))
  const stopped = boot()
  expect(stopped.state.carts[0]).toMatchObject({ driver: null, passenger: null })
  // First the absent host's controls lapse, later the seats themselves.
  expect(ctx.deadline).toBe(Date.now() + grace)
  const left = Date.now()
  const end = Date.now() + retention
  vi.setSystemTime(ctx.deadline)
  stopped.alarm()
  expect(stopped.state.players).toHaveLength(2)
  expect(ctx.deadline).toBe(left + hold)
  vi.setSystemTime(ctx.deadline)
  stopped.alarm()
  expect(stopped.state.players).toHaveLength(0)
  expect(ctx.deadline).toBe(end)
  vi.setSystemTime(end)
  boot().alarm()
  expect(data.size).toBe(0)
  expect(ctx.deadline).toBeNull()
})
test('late arrivals get current shared state, never personal camera, audio or graphics', () => {
  const { sockets, boot } = runtime(2)
  const w = boot()
  const a = w.state.players[0]
  const send = (m) => w.webSocketMessage(sockets[0], JSON.stringify(m))
  a.pose = { room: 'ramo', x: 0, z: -2.72, y: 0, mode: 0, pitch: 0, yaw: 0 }
  send({ type: 'object', action: 'project', on: true })
  send({ type: 'environment', action: 'era', year: 1957 })
  send({ type: 'environment', action: 'weather', kind: 'rain', wind: 4 })
  send({ type: 'activity', action: 'board', row: 0, bit: 1, command: 1 })
  const once = w.state.world.activities.board[0]
  send({ type: 'activity', action: 'board', row: 0, bit: 1, command: 1 })
  const restored = boot()
  const last = sockets[1].messages.at(-1)
  expect(last.world.objects.projector).toBe(true)
  expect(last.world.climate.wind).toBe(4)
  expect(last.world.era).toBe(1957)
  expect(last.world.activities.board[0]).toBe(once)
  expect(last.world).toEqual(JSON.parse(JSON.stringify(restored.state.world)))
  for (const key of ['camera', 'graphics', 'audio']) expect(last).not.toHaveProperty(key)
})
test('eight live players converge over 50 ms ticks and reconnect from serialized attachments', () => {
  const { sockets, boot, data } = runtime(8)
  const w = boot()
  const ticks = []
  const frames = process.env.ROOM_BENCH === '1' ? 1200 : 20
  for (const ws of sockets) w.webSocketMessage(ws, 'move-frames')
  for (let i = 0; i < frames; i++) {
    if (i % 2 === 0)
      sockets.forEach((ws, k) => {
        w.webSocketMessage(
          ws,
          JSON.stringify({
            type: 'move',
            seq: i + 1,
            pose: {
              room: '',
              x: k * 5 - 20,
              z: Math.round(Math.sin(i / 120) * 1200) / 100,
              y: 90,
              yaw: 0,
              pitch: 0,
              mode: 1,
            },
          }),
        )
      })
    const start = performance.now()
    vi.advanceTimersByTime(50)
    ticks.push(performance.now() - start)
    for (const ws of sockets) ws.messages.length = 0
  }
  const restored = boot()
  expect(restored.sockets.size).toBe(8)
  expect(restored.state.players.map((p) => p.pose)).toEqual(w.state.players.map((p) => p.pose))
  for (const ws of sockets) expect(ws.messages.at(-1).players).toHaveLength(8)
  if (process.env.ROOM_BENCH === '1') {
    ticks.sort((a, b) => a - b)
    console.log(
      'Local Worker callback ms',
      JSON.stringify({
        ticks: frames,
        p50: ticks[600],
        p95: ticks[1140],
        max: ticks.at(-1),
        storedBytes: Buffer.byteLength(JSON.stringify(data.get('room'))),
      }),
    )
  }
})
test('snapshot requests include all already received movement even before the next timer tick', () => {
  const { sockets, boot } = runtime(2)
  const w = boot()
  const move = (ws, x, seq, z) =>
    w.webSocketMessage(
      ws,
      JSON.stringify({
        type: 'move',
        seq,
        pose: { room: '', x, z, mode: 1, y: 90, pitch: 0, yaw: 0 },
      }),
    )
  move(sockets[0], 0, 1, 0)
  move(sockets[1], 10, 1, 0)
  vi.advanceTimersByTime(100)
  move(sockets[0], 0, 2, 0.1)
  move(sockets[1], 10, 2, 0.1)
  w.webSocketMessage(sockets[0], JSON.stringify({ type: 'resync' }))
  expect(sockets[0].messages.at(-1).players.map((p) => p.pose.z)).toEqual([0.1, 0.1])
})
test('a dropped link keeps its last accepted input through the reconnect grace window', () => {
  const { sockets, boot } = runtime(2)
  const w = boot()
  const move = (seq, z) =>
    w.webSocketMessage(
      sockets[1],
      JSON.stringify({
        type: 'move',
        seq,
        pose: { room: '', x: 10, z, mode: 1, y: 90, pitch: 0, yaw: 0 },
      }),
    )
  move(1, 0)
  vi.advanceTimersByTime(100)
  move(2, 0.1)
  w.webSocketClose(sockets[1], 4010)
  expect(w.state.players[1].until).toBe(Date.now() + hold)
  expect(w.state.players[1].pose.z).toBe(0.1)
})
test('delayed far-away moves share one frame, only for clients that asked for batches', () => {
  const { sockets, boot } = runtime(8)
  const w = boot()
  // Every pair is beyond the 110 m at which updates are sent at once.
  const spots = [[-300, -152], [-22, 300], [260, 300], [-300, 300], [-22, -450], [-160, 300], [130, 300], [-160, -450]]
  const pose = (k, z) => ({ room: '', x: spots[k][0], z: spots[k][1] + z, mode: 1, y: 90, pitch: 0, yaw: 0 })
  w.state.players.forEach((p, k) => (p.pose = pose(k, 0)))
  const current = sockets.slice(0, 4),
    older = sockets.slice(4)
  for (const ws of current) w.webSocketMessage(ws, 'move-frames')
  const step = (seq) => {
    sockets.forEach((ws, k) =>
      w.webSocketMessage(ws, JSON.stringify({ type: 'move', seq, pose: pose(k, seq / 10) })),
    )
    for (const ws of sockets) ws.messages.length = 0
    vi.advanceTimersByTime(260)
    return sockets.map((ws) => ws.messages.filter((m) => m.type === 'move' || m.type === 'moves'))
  }
  // The first accepted move after joining counts as a jump, sent at once.
  step(1)
  for (const seq of [2, 3]) {
    const received = step(seq)
    for (const [k, ws] of current.entries()) {
      expect(received[k]).toHaveLength(1)
      expect(received[k][0].type).toBe('moves')
      // The batch carries exactly what an older client gets one by one.
      const others = w.state.players.filter((p) => p.id !== ws.deserializeAttachment().id)
      expect(received[k][0].moves).toEqual(
        others.map((p) => ({ type: 'move', id: p.id, pose: p.pose, jump: false })),
      )
    }
    for (const [k, ws] of older.entries()) {
      expect(received[k + 4].map((m) => m.type)).toEqual(Array(7).fill('move'))
      expect(received[k + 4].map((m) => m.id)).not.toContain(ws.deserializeAttachment().id)
      expect(received[k + 4].map((m) => m.pose)).toEqual(
        w.state.players.filter((p) => p.id !== ws.deserializeAttachment().id).map((p) => p.pose),
      )
      expect(w.state.players[0].pose.z).toBeCloseTo(spots[0][1] + seq / 10)
    }
  }
})

test.each([
  ['Fleming',168.35,104.96,105.74,169.12,106.52,1.36],
  ['Bechtel',74.28,-337.55,-336.51,74.8,-335.99,7.6],
])('%s keeps the turn when a delayed pair of flight updates arrives in one tick',
  (name,x,start,bend,endX,endZ,y)=>{
    const { sockets,boot }=runtime(2)
    const w=boot()
    const send=(seq,x,z)=>w.webSocketMessage(sockets[0],JSON.stringify({
      type:'move',seq,pose:{room:'',mode:1,x,z,y,yaw:2.36,pitch:0},
    }))
    send(1,x,start)
    vi.advanceTimersByTime(203)
    send(2,x,bend)
    vi.advanceTimersByTime(25)
    send(3,endX,endZ)
    vi.advanceTimersByTime(100)
    expect(sockets[0].messages.filter(m=>m.type==='correct')).toEqual([])
    expect(w.state.players[0].pose).toMatchObject({x:endX,z:endZ})
  },
)

test('a chat waiting for review leaves the alarm for a handover where it was', () => {
  const { sockets, boot, ctx } = runtime(3)
  const w = boot()
  const [, b, c] = w.state.players
  b.pose = { room: '', mode: 0, x: -11, z: 103, y: 1, yaw: 0, pitch: 0 }
  w.webSocketClose(sockets[2], 1006)
  const passes = c.until - hold + grace
  expect(ctx.deadline).toBe(passes)
  vi.setSystemTime(Date.now() + 35000)
  w.webSocketMessage(sockets[1], JSON.stringify({ type: 'chat', text: 'Nice evening' }))
  expect(b.pending).toBeTruthy()
  expect(ctx.deadline).toBe(passes)
})

test('steps bunched by the network are merged, but never across a corner', () => {
  const { sockets, boot } = runtime(2)
  const w = boot()
  const [a] = w.state.players
  let seq = 0
  const send = (x, z, extra, jump = false) => {
    const pose = { room: '', mode: 0, x, z, y: ground(x, z), yaw: Math.PI / 2, pitch: 0, ...extra }
    w.webSocketMessage(sockets[0], JSON.stringify({ type: 'move', seq: ++seq, pose, jump }))
  }
  const heard = (i, type) => sockets[i].messages.filter((m) => m.type === type).length
  const stand = (x, z, extra) => {
    send(x, z, extra, true)
    vi.advanceTimersByTime(500)
  }
  const arrives = (x, z) => {
    w.tick()
    expect(heard(0, 'correct')).toBe(0)
    expect(a.pose).toMatchObject({ x, z })
  }

  // A straight burst is one step to everyone else.
  stand(-26, -28)
  const before = heard(1, 'move')
  for (let i = 1; i <= 5; i++) send(-26 + i / 2, -28)
  arrives(-23.5, -28)
  expect(heard(1, 'move')).toBe(before + 1)

  // Round the corner of a building.
  stand(-29.5, -18)
  send(-28.5, -18)
  send(-28.5, -19)
  arrives(-28.5, -19)

  // A turn on a bike, which the straight line would take sideways.
  stand(-26, -28, { mode: 2 })
  send(-24.5, -28, { mode: 2 })
  send(-24.5, -29.5, { mode: 2, yaw: 0 })
  arrives(-24.5, -29.5)

  // Round a parked cart.
  Object.assign(w.state.carts[0], { x: -25, z: -28, yaw: 0 })
  stand(-26.6, -26.5)
  send(-25, -25.2)
  send(-23.4, -26.5)
  arrives(-23.4, -26.5)
})
