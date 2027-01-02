import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// Directions end by themselves once the visitor is close to where they were going.
const air = { overhead: false }
vi.mock('../src/app/ui', () => {
  const elements = new Map()
  return {
    $: (name) => elements.get(name) ?? elements.set(name, node()).get(name),
    dialog: { open: false },
    icon: () => '',
  }
})
vi.mock('../src/wayfinding/line.js', () => ({
  ribbon: () => ({ mesh: { visible: true }, trim() {}, dispose() {} }),
}))
vi.mock('../src/wayfinding/flight.js', () => ({
  flightPath: (place) => ({
    place,
    goal: { name: 'South door', position: [10, 0], entry: true },
    line: [[0, 0], [10, 0]],
    metres: 10,
    flight: true,
  }),
  flightMarkers: () => ({
    hide() {},
    show: () => ({ turn: 0, metres: air.overhead ? 1 : 40, overhead: air.overhead }),
  }),
}))

function node() {
  const parts = new Map()
  const part = (name) => parts.get(name) ?? parts.set(name, node()).get(name)
  const classes = new Set()
  return {
    hidden: false,
    textContent: '',
    style: {},
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    append() {},
    querySelector: part,
    get firstElementChild() {
      return part('first')
    },
    get lastElementChild() {
      return part('last')
    },
  }
}

const { directions } = await import('../src/wayfinding/directions.js')

let made
beforeEach(() => {
  air.overhead = false
  made = []
  vi.stubGlobal('document', {
    body: node(),
    createElement: (tag) => {
      const el = node()
      made.push([tag, el])
      return el
    },
    querySelector: () => node(),
  })
})
afterEach(() => vi.unstubAllGlobals())

const place = { name: 'Braun Gym', x: 40, z: 2 }
const door = { name: 'South door', position: [10, 0], entry: true, walkRadius: 0.95 }
const walk = { place, goal: door, line: [[0, 0], [10, 0]], metres: 10, bike: false }

function trip(route = walk, { paths = [] } = {}) {
  const state = { cart: false }
  const player = { x: 0, z: 0, yaw: Math.PI / 2 }
  const memory = { keep: vi.fn(), recall: () => undefined }
  const nav = directions({
    p: player,
    cam: {},
    scene: {},
    paths,
    rooms: { location: () => undefined },
    world: { ground: () => 0, blocked: () => true, bikeBlocked: () => false },
    origin: () => undefined,
    depart: () => true,
    invalidate() {},
    openMap() {},
    inCart: () => state.cart,
    memory,
  })
  const hud = made.find(([tag]) => tag === 'div')[1]
  if (route) nav.start(route, true, { stay: true })
  return { nav, state, player, memory, hud, summary: () => hud.querySelector('em').textContent }
}
// Stand somewhere for a while, a frame at a time.
function wait(nav, from, ms, mode = 0) {
  for (let now = from; now <= from + ms; now += 250) nav.tick(now, mode, false)
}

test('walking up to a door ends the route', () => {
  const { nav, player, hud, memory } = trip()
  player.x = 7.5
  nav.tick(100, 0, false)
  expect(nav.running).toBe(true)
  wait(nav, 350, 2500)
  expect(nav.running).toBe(false)
  expect(hud.hidden).toBe(true)
  // A reload must not bring a finished trip back.
  expect(memory.keep).toHaveBeenLastCalledWith(undefined)
})

test('a route stays up while the door is still some way off', () => {
  const { nav, player } = trip()
  player.x = 5
  wait(nav, 100, 8000)
  expect(nav.running).toBe(true)
})

test('brushing past and walking on keeps the route', () => {
  const { nav, player } = trip()
  player.x = 8
  nav.tick(100, 0, false)
  player.x = 5
  nav.tick(600, 0, false)
  player.x = 8
  nav.tick(2500, 0, false)
  expect(nav.running).toBe(true)
})

test('the entrance walked to is still the one offered after the route ends', () => {
  const { nav, player } = trip()
  player.x = 7.5
  wait(nav, 100, 3000)
  expect(nav.running).toBe(false)
  // Not at the door yet.
  expect(nav.reachedEntrance).toBeUndefined()
  player.x = 9.8
  expect(nav.reachedEntrance).toBe(place)
  player.x = 0
  expect(nav.reachedEntrance).toBeUndefined()
  player.x = 9.8
  expect(nav.reachedEntrance).toBeUndefined()
})

test('a route closed by hand leaves no entrance behind', () => {
  const { nav, player } = trip()
  player.x = 9.8
  nav.tick(100, 0, false)
  nav.stop()
  expect(nav.reachedEntrance).toBeUndefined()
})

test('a bike at a door keeps Dismount until the rider is on foot', () => {
  const { nav, player, hud } = trip({ ...walk, goal: { ...door, walkRadius: undefined }, bike: true })
  player.x = 9
  wait(nav, 100, 8000, 2)
  expect(nav.running).toBe(true)
  expect(hud.hidden).toBe(false)
})

test('arriving overhead ends a flight', () => {
  const { nav } = trip({ ...walk, flight: true })
  wait(nav, 100, 4000, 1)
  expect(nav.running).toBe(true)
  air.overhead = true
  wait(nav, 5000, 2500, 1)
  expect(nav.running).toBe(false)
})

// A walk along the road to the door.
const road = [[[[0, 0], [60, 0]], 6, 'service']]
async function drive(target) {
  const t = trip(null, { paths: road })
  t.state.cart = true
  const route = await t.nav.plan(target, false, new AbortController().signal)
  t.nav.start(route, true)
  return t
}

test('pulling up beside the destination ends the drive', async () => {
  const { nav, player } = await drive({ name: 'Braun Gym', x: 40, z: 2 })
  player.x = 20
  wait(nav, 100, 8000)
  expect(nav.running).toBe(true)
  player.x = 38
  wait(nav, 9000, 2500)
  expect(nav.running).toBe(false)
})

test('a drive that leaves a long walk stays up for it', async () => {
  const { nav, player, summary } = await drive({ name: 'Far hall', x: 40, z: 40 })
  player.x = 40
  wait(nav, 100, 8000)
  expect(nav.running).toBe(true)
  expect(summary()).toBe('Park here and walk 40 m')
})

test('a race line is left for the race to take down', () => {
  const { nav, player } = trip({ ...walk, place: { ...place, passing: true, race: true } })
  player.x = 9.8
  wait(nav, 100, 8000)
  expect(nav.running).toBe(true)
})
