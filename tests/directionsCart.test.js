import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// A walk you chose survives a cart ride and a photo. The main loop passes
// `hide` for both, and for a game in progress, which still ends the trip.
const ribbons = []
vi.mock('../src/ui', () => {
  const elements = new Map()
  return {
    $: (name) => elements.get(name) ?? elements.set(name, node()).get(name),
    dialog: { open: false },
    icon: () => '',
  }
})
vi.mock('../src/wayfinding/line.js', () => ({
  ribbon: () => {
    const strip = { mesh: { visible: true }, trim() {}, dispose: vi.fn() }
    ribbons.push(strip)
    return strip
  },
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

let body, made
beforeEach(() => {
  ribbons.length = 0
  made = []
  body = node()
  vi.stubGlobal('document', {
    body,
    createElement: (tag) => {
      const el = node()
      made.push([tag, el])
      return el
    },
    querySelector: () => node(),
  })
})
afterEach(() => vi.unstubAllGlobals())

const place = { name: 'Braun Gym', i: 3 }
function trip() {
  const state = { cart: false }
  const nav = directions({
    p: { x: 0, z: 0, yaw: 0 },
    cam: {},
    scene: {},
    paths: [],
    rooms: { location: () => undefined },
    world: { ground: () => 0 },
    origin: () => undefined,
    depart: () => true,
    invalidate() {},
    openMap() {},
    inCart: () => state.cart,
  })
  const hud = made.find(([tag]) => tag === 'div')[1]
  nav.start(
    {
      place,
      goal: { name: 'south door', position: [10, 0] },
      line: [[0, 0], [10, 0]],
      metres: 10,
      bike: false,
    },
    true,
  )
  return { nav, state, hud, summary: () => hud.querySelector('em').textContent }
}

test('getting into a cart keeps the destination and takes down the line', () => {
  const { nav, state, hud, summary } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  expect(nav.running).toBe(true)
  expect(nav.active).toMatchObject({ place, paused: true, cart: true })
  expect(nav.line).toBeUndefined()
  expect(hud.hidden).toBe(false)
  expect(summary()).toBe('Park to walk there')
  expect(ribbons[0].dispose).toHaveBeenCalled()
})

test('a later frame in the cart changes nothing', () => {
  const { nav, state } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  const kept = nav.active
  expect(kept).toBeTruthy()
  nav.tick(200, 2, true)
  expect(nav.active).toBe(kept)
})

test('parking looks for a new walk to the same place', () => {
  const { nav, state, summary } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  state.cart = false
  nav.tick(200, 0, false)
  expect(summary()).toBe('Finding a new path…')
  expect(nav.active).toMatchObject({ place, bike: false })
})

test('a photo hides the line and the same trip comes back after it', () => {
  const { nav, hud } = trip()
  body.classList.add('photo')
  nav.tick(100, 0, true)
  expect(nav.running).toBe(true)
  expect(ribbons[0].mesh.visible).toBe(false)
  body.classList.remove('photo')
  nav.tick(200, 0, false)
  expect(nav.running).toBe(true)
  expect(hud.hidden).toBe(false)
  expect(ribbons[0].mesh.visible).toBe(true)
  expect(ribbons).toHaveLength(1)
})

test('starting a game still ends the route', () => {
  const { nav, hud } = trip()
  nav.tick(100, 0, true)
  expect(nav.running).toBe(false)
  expect(hud.hidden).toBe(true)
})

test.each(['pending', 'failed'])('reboarding discards a %s parking route', async phase => {
  const { nav, state, summary } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  state.cart = false
  nav.tick(200, 0, false)
  const search = nav.active.search
  expect(summary()).toBe('Finding a new path…')
  // This fixture has no usable origin, so the search fails on the next turn.
  if (phase === 'failed') {
    await search
    expect(summary()).toBe('Move to a clear path')
  }
  state.cart = true
  nav.tick(300, 2, true)
  await search
  expect(summary()).toBe('Park to walk there')
  expect(nav.active).toMatchObject({ place, paused: true, cart: true })
  state.cart = false
  nav.tick(400, 0, false)
  expect(summary()).toBe('Finding a new path…')
  expect(nav.active.search).not.toBe(search)
})
