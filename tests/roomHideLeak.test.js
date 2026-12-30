// A whole round through the Worker, reading every frame that leaves it. A
// seeker, or anyone outside the round, is never sent where a hidden player is.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const sight = vi.hoisted(() => ({ sees: () => false }))
vi.mock('../src/rules/hideSight.js', () => ({
  sightOf: () => (area, from, to) => sight.sees(from, to, area),
}))
vi.mock('../rooms/hideSpots.json', () => ({
  default: { areas: { linde: { base: [-150.25, 178.5, 0], gather: [-160.75, 186.25, 0], spots: [] } } },
}))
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

import { lobby, enter, persist, attachment } from '../rooms/state.js'
import { CampusRoom } from '../rooms/worker.js'
import { ground } from '../rooms/playfield.js'
import { protocol } from '../src/together/protocol.js'
import { times } from '../src/rules/hide.js'

beforeEach(() => {
  sight.sees = () => false
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const at = (x, z, extra = {}) => ({
  room: '', mode: 0, x, z, y: Math.round(ground(x, z) * 100) / 100, yaw: 0, pitch: 0, sitting: false, ...extra,
})

function socket(saved) {
  return {
    readyState: WebSocket.OPEN,
    raw: [],
    accept() {},
    send(text) {
      this.raw.push(text)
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
    frames() {
      return this.raw.map((text) => JSON.parse(text))
    },
    hide(event) {
      return this.frames().filter((m) => m.type === 'hide' && m.event === event)
    },
  }
}

function runtime(count) {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(1e9)
  const room = lobby(crypto.randomUUID())
  const sockets = Array.from({ length: count }, (_, i) => socket(attachment(enter(room, room.key, null, Date.now(), !i))))
  const data = new Map([['room', structuredClone(persist(room))]])
  const ctx = {
    getWebSockets: () => sockets.filter((s) => s.readyState === WebSocket.OPEN),
    acceptWebSocket: (ws) => sockets.push(ws),
    storage: {
      kv: {
        get: (k) => structuredClone(data.get(k)),
        put: (k, v) => data.set(k, structuredClone(v)),
        delete: (k) => data.delete(k),
      },
      setAlarm: () => {},
      deleteAlarm: () => {},
    },
  }
  let worker
  const boot = () => {
    const now = Date.now()
    vi.clearAllTimers()
    vi.setSystemTime(now)
    return (worker = new CampusRoom(ctx, {}))
  }
  boot()
  let seq = 0
  const say = (i, msg) => worker.webSocketMessage(sockets[i], JSON.stringify(msg))
  const move = (i, pose, extra) => say(i, { type: 'move', seq: ++seq, pose, ...extra })
  const player = (i) => worker.state.players.find((p) => p.id === i + 1)
  const run = (ms) => vi.advanceTimersByTime(ms)
  // Walk several players at once, 0.45 m each tenth of a second.
  const walk = (goals, noise = () => {}) => {
    for (let step = 0; step < 200; step++) {
      let going = false
      for (const [i, [x, z]] of goals) {
        const from = player(i).pose
        const d = Math.hypot(x - from.x, z - from.z)
        if (d < 0.005) continue
        going = true
        const k = Math.min(1, 0.45 / d)
        move(i, at(from.x + (x - from.x) * k, from.z + (z - from.z) * k))
      }
      run(100)
      if (!going) return
      noise(step)
    }
    throw new Error('Walkers never arrived')
  }
  // Join or return the way a browser does.
  const connect = (action, token) => {
    const server = socket()
    vi.stubGlobal('WebSocketPair', function () {
      return { 0: {}, 1: server }
    })
    vi.stubGlobal('Response', class {})
    const offer = [protocol, action, worker.state.key, ...(token ? [token] : [])].join(', ')
    worker.fetch({ url: 'http://room/', headers: { get: () => offer } })
    vi.unstubAllGlobals()
    return server
  }
  return { sockets, boot, say, move, player, run, walk, connect, room: () => worker }
}

// Every place named anywhere in a frame.
function places(value, out = []) {
  if (!value || typeof value !== 'object') return out
  if (typeof value.x === 'number' && typeof value.z === 'number') out.push(value.x + ',' + value.z)
  for (const inner of Object.values(value)) places(inner, out)
  return out
}

test('a whole round never tells a seeker or an onlooker where the hidden are', () => {
  const r = runtime(5)
  const { sockets, say, move, player, run, walk } = r
  const [seeker, , , , onlooker] = sockets
  const hiders = [1, 2, 3]
  // Everywhere each hider has been while hidden.
  const been = new Map(hiders.map((i) => [i, new Set()]))
  const note = () => {
    for (const i of hiders) been.get(i).add(player(i).pose.x + ',' + player(i).pose.z)
  }
  const leaks = (ws, ...from) =>
    places(ws.frames()).filter((p) => from.some((i) => been.get(i).has(p)))
  // Players who opted into batched movement take another path out.
  say(0, 'move-frames')
  sockets[0].raw.length = 0
  sockets.forEach((_, i) => move(i, at(-158 + i, 180)))
  run(100)
  say(0, { type: 'hide', action: 'create', area: 'linde' })
  for (const i of hiders) say(i, { type: 'hide', action: 'join' })
  for (const ws of sockets) ws.raw.length = 0
  say(0, { type: 'hide', action: 'start' })
  expect(r.room().state.hide).toMatchObject({ phase: 'hiding', seekers: [1] })
  for (const i of hiders) expect(sockets[i].hide('place')).toHaveLength(1)
  note()

  // Everything the others might try while the hiders walk off.
  let n = 0
  const pry = () => {
    n++
    if (n % 7 === 1) say(0, { type: 'resync' })
    if (n % 9 === 2) say(0, { type: 'object', action: 'sit', serial: n, x: 0, z: 0 })
    if (n % 11 === 3) say(4, { type: 'look', index: n % 8 })
    if (n % 13 === 4) say(4, { type: 'teleport', id: 2, seq: 1000 + n })
    if (n % 15 === 5) say(4, { type: 'resync' })
    if (n % 6 === 0) say(4, { type: 'chat', phrase: 0 })
    if (n % 10 === 0) move(0, { ...player(0).pose, yaw: (n % 6) / 2 })
  }
  const spots = [[1, [-167.37, 172.83]], [2, [-143.71, 196.59]], [3, [-166.13, 197.41]]]
  walk(spots, (step) => {
    note()
    pry()
    if (step === 12) r.boot()
  })
  note()

  run(times.hiding)
  expect(r.room().state.hide.phase).toBe('seeking')
  // A newcomer and a returning onlooker, mid-round.
  const newcomer = r.connect('join')
  expect(newcomer.frames()[0]).toMatchObject({ type: 'joined', hideseek: 1 })
  r.room().webSocketClose(onlooker, 4010)
  const back = r.connect('return', player(4).token)
  r.boot()
  // Sight is closed: hiders shuffle about and the seeker goes looking.
  walk(
    [[0, [-155.55, 186.35]], [1, [-165.21, 171.43]], [2, [-145.91, 194.27]]],
    () => {
      note()
      pry()
    },
  )
  note()

  const listening = [seeker, onlooker, newcomer, back]
  const finals = ['-167.37', '-165.21', '-143.71', '-145.91', '-166.13', '197.41']
  for (const ws of listening) {
    expect(ws.raw.length).toBeGreaterThan(2)
    expect(leaks(ws, ...hiders)).toEqual([])
    for (const text of ws.raw) for (const number of finals) expect(text).not.toContain(number)
    expect(ws.hide('seen')).toEqual([])
  }
  // Four play, so a found hider will seek: hiders are told no more than that.
  for (const i of hiders) expect(leaks(sockets[i], ...hiders.filter((k) => k !== i))).toEqual([])
  // Hidden players look away to screens that know nothing of the game.
  const state = seeker.frames().filter((m) => m.type === 'state').at(-1)
  expect(state.players.slice(1, 4)).toMatchObject([
    { away: true, pose: null, hidden: true },
    { away: true, pose: null, hidden: true },
    { away: true, pose: null, hidden: true },
  ])

  // One comes into view, moves, and slips away again.
  const one = () => player(1).pose
  sight.sees = (from, to) => Math.hypot(to.x - one().x, to.z - one().z) < 0.01
  seeker.raw.length = 0
  run(100)
  expect(seeker.hide('seen')).toEqual([{ type: 'hide', event: 'seen', id: 2, pose: one() }])
  // So are the other hiders, once it is in their sight.
  expect(sockets[2].hide('seen').at(-1)).toMatchObject({ id: 2 })
  walk([[1, [-163.11, 173.53]]])
  const moved = seeker.frames().flatMap((m) => (m.type === 'moves' ? m.moves : [m])).filter((m) => m.type === 'move')
  expect(moved.length).toBeGreaterThan(2)
  expect(moved.every((m) => m.id === 2)).toBe(true)
  expect(moved.at(-1).pose).toEqual(one())
  say(0, { type: 'resync' })
  run(600)
  say(0, { type: 'resync' })
  expect(seeker.frames().at(-1).players[1].pose).toEqual(one())
  expect(leaks(seeker, 2, 3)).toEqual([])
  expect(leaks(back, ...hiders)).toEqual([])

  sight.sees = () => false
  seeker.raw.length = 0
  // The very first step out of sight is not sent.
  move(1, at(one().x + 0.45, one().z))
  run(100)
  expect(seeker.hide('lost')).toEqual([{ type: 'hide', event: 'lost', id: 2 }])
  walk([[1, [-161.13, 172.11]]])
  expect(places(seeker.frames()).filter((p) => p === one().x + ',' + one().z)).toEqual([])
  expect(seeker.frames().filter((m) => m.type === 'move' || m.type === 'moves')).toEqual([])

  // A hider who stands still is found by the seeker walking.
  const still = player(2).pose
  sight.sees = (from, to) => from.x < -158 && to.x === still.x && to.z === still.z
  seeker.raw.length = 0
  run(100)
  expect(seeker.hide('seen')).toEqual([])
  walk([[0, [-159.5, 186.35]]])
  run(100)
  expect(seeker.hide('seen')).toEqual([{ type: 'hide', event: 'seen', id: 3, pose: still }])
  walk([[0, [-155.55, 186.35]]])
  run(100)
  expect(seeker.hide('lost')).toEqual([{ type: 'hide', event: 'lost', id: 3 }])

  // Tagged, a hider joins the seekers and is shown no more than they are.
  sight.sees = (from, to) => to.x === still.x && to.z === still.z
  walk([[0, [still.x, still.z + 3]]])
  move(0, { ...player(0).pose, yaw: 0 })
  run(100)
  sockets[2].raw.length = 0
  say(0, { type: 'hide', action: 'tag' })
  expect(r.room().state.hide.found[3]).toMatchObject({ by: 1 })
  expect(r.room().state.hide.seekers).toEqual([1, 3])
  expect(sockets[2].hide('found')).toEqual([{ type: 'hide', event: 'found', id: 3, by: 1 }])
  const converted = sockets[2].frames().find((m) => m.type === 'state')
  expect(converted.players[1]).toMatchObject({ hidden: true, pose: null })
  expect(converted.players[3]).toMatchObject({ hidden: true, pose: null })
  sockets[2].raw.length = 0
  walk([[1, [-163.3, 172.5]], [3, [-164.4, 196.2]]])
  expect(sockets[2].frames().filter((m) => m.type === 'move' && [2, 4].includes(m.id))).toEqual([])

  // Time runs out, and everyone sees everyone.
  seeker.raw.length = 0
  while (r.room().state.hide.phase === 'seeking') run(1000)
  expect(r.room().state.hide.phase).toBe('reveal')
  const reveal = seeker.frames().filter((m) => m.type === 'state').at(-1)
  expect(reveal.players.slice(1, 4).map((p) => p.pose)).toEqual(hiders.map((i) => player(i).pose))
})

test('a player returning mid-round is put where the room has them', () => {
  const r = runtime(3)
  const { sockets, say, move, player, run } = r
  sockets.forEach((_, i) => move(i, at(-158 + i, 180)))
  run(100)
  say(0, { type: 'hide', action: 'create', area: 'linde' })
  say(1, { type: 'hide', action: 'join' })
  say(0, { type: 'hide', action: 'start' })
  const where = player(1).pose
  const token = player(1).token
  r.room().webSocketClose(sockets[1], 4010)
  run(5000)
  const back = r.connect('return', token)
  expect(back.hide('place')).toEqual([{ type: 'hide', event: 'place', pose: where }])
  run(times.away)
  expect(r.room().state.hide.out).toEqual({})
})
