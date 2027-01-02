import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// A walk you chose survives a cart ride and a photo. The main loop passes
// `hide` for both, and for a game in progress, which still ends the trip.
const ribbons = []
vi.mock('../src/app/ui', () => {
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

const place = { name: 'Braun Gym', x: 40, z: 2 }
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
function trip(start = {}, paths = [], extra = {}) {
  const state = { cart: false }
  const depart = vi.fn(() => true)
  const player = { x: 0, z: 0, yaw: Math.PI / 2 }
  const nav = directions({
    p: player,
    cam: {},
    scene: {},
    paths,
    rooms: { location: () => undefined },
    // A walker could not pass anywhere; the cart can. The cart's test decides.
    world: { ground: () => 0, blocked: () => true, bikeBlocked: () => false },
    origin: () => undefined,
    depart,
    invalidate() {},
    openMap() {},
    inCart: () => state.cart,
    ...extra,
  })
  const hud = made.find(([tag]) => tag === 'div')[1]
  // `null`: a freshly opened page with nothing under way.
  if (start) nav.start(
    {
      place,
      goal: { name: 'south door', position: [10, 0] },
      line: [[0, 0], [10, 0]],
      metres: 10,
      bike: false,
    },
    true,
    start,
  )
  return { nav, state, depart, player, hud, summary: () => hud.querySelector('em').textContent }
}

test('getting into a cart keeps the destination and takes down the line', async () => {
  const { nav, state, hud, summary } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  expect(nav.running).toBe(true)
  expect(nav.active).toMatchObject({ place, paused: true, cart: true })
  expect(nav.line).toBeUndefined()
  expect(hud.hidden).toBe(false)
  expect(summary()).toBe('Park to walk there')
  expect(ribbons[0].dispose).toHaveBeenCalled()
})

test('a later frame in the cart changes nothing', async () => {
  const { nav, state } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  const kept = nav.active
  expect(kept).toBeTruthy()
  nav.tick(200, 2, true)
  expect(nav.active).toBe(kept)
})

test('parking looks for a new walk to the same place', async () => {
  const { nav, state, summary } = trip()
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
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

test('a line offered to someone already on their way leaves them as they are', () => {
  expect(trip().depart).toHaveBeenCalledWith(false, undefined)
  const { nav, depart } = trip({ stay: true })
  expect(depart).not.toHaveBeenCalled()
  expect(nav.running).toBe(true)
})

// A walk along the road to the door.
const road = [[[[0, 0], [40, 0]], 6, 'service']]

test('where a cart can go, the trip becomes a drive to near the door', async () => {
  const { nav, state, player, hud, summary, depart } = trip({}, road)
  depart.mockClear()
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  expect(nav.active).toMatchObject({ place, drive: true })
  nav.tick(200, 2, true)
  expect(nav.line.line.at(-1)).toEqual([40, 0])
  expect(summary()).toBe('Drive · 42 m')
  player.x = 38
  nav.tick(300, 2, true)
  expect(summary()).toBe('Park here and walk 2 m')
  expect(hud.hidden).toBe(false)
  expect(depart).not.toHaveBeenCalled()
  state.cart = false
  nav.tick(400, 0, false)
  expect(summary()).toBe('Finding a new path…')
  expect(nav.active).toMatchObject({ place, bike: false })
})

test('a destination chosen at the wheel is planned as a drive', async () => {
  const { nav, state } = trip({}, road)
  state.cart = true
  const route = await nav.plan(place, false, new AbortController().signal)
  expect(route).toMatchObject({ place, drive: true })
})

test('a drive is looked for again once the cart has got somewhere else', async () => {
  const { nav, state, player, summary } = trip({}, road)
  player.z = 100
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  expect(summary()).toBe('Park to walk there')
  nav.tick(200, 2, true)
  player.z = 1
  nav.tick(3000, 2, true)
  await settle()
  nav.tick(3100, 2, true)
  expect(summary()).toMatch(/^Drive · /)
})

test('asking to fly from a cart says to park first', () => {
  const { nav, state } = trip()
  state.cart = true
  expect(nav.unavailable(place, false, true)).toBe('Park the cart to fly.')
  expect(nav.unavailable(place, false)).toBe('No drive from here. Park the cart to walk there.')
})

// Both cases from the integration fix 45fb1e5 to the first cart change.
test.each(['pending', 'failed'])('reboarding discards a %s parking route', async (phase) => {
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
  await settle()
  expect(summary()).toBe('Park to walk there')
  expect(nav.active).toMatchObject({ place, paused: true, cart: true })
  state.cart = false
  nav.tick(400, 0, false)
  expect(summary()).toBe('Finding a new path…')
  expect(nav.active.search).not.toBe(search)
})

test('the chosen place stays known while a drive is still being looked for', async () => {
  const { nav, state } = trip({}, road)
  state.cart = true
  nav.tick(100, 2, true)
  expect(nav.destination).toBe(place)
  await settle()
  expect(nav.destination).toBe(place)
  nav.stop()
  expect(nav.destination).toBeUndefined()
})

test('the chosen place is kept, and forgotten when the trip ends', () => {
  const memory = { keep: vi.fn(), recall: () => undefined }
  const { nav } = trip({}, [], { memory })
  expect(memory.keep).toHaveBeenLastCalledWith(place)
  nav.stop()
  expect(memory.keep).toHaveBeenLastCalledWith(undefined)
})

test('after a reload the kept place is routed to again from where they stand', async () => {
  const memory = { keep: vi.fn(), recall: () => place }
  const { nav, depart } = trip(null, [], { memory })
  expect(nav.running).toBe(false)
  nav.tick(100, 0, false)
  expect(nav.destination).toBe(place)
  expect(nav.running).toBe(true)
  expect(depart).not.toHaveBeenCalled()
})

test('a trip set aside can be taken up again from wherever they stand', () => {
  const { nav, depart } = trip(null)
  nav.resume(place)
  expect(nav.destination).toBe(place)
  expect(nav.running).toBe(true)
  expect(depart).not.toHaveBeenCalled()
})

const racing = { name: 'Gate 1', x: 40, z: 0, passing: true, race: true, atWheel: true }

test('taking a race line down leaves the visitor\u2019s own destination stored', () => {
  const memory = { keep: vi.fn(), recall: () => undefined }
  const { nav } = trip(null, [], { memory })
  nav.resume(racing)
  memory.keep.mockClear()
  nav.stop()
  expect(memory.keep).not.toHaveBeenCalled()
})

test('a shoot-out racer who drives to the gym is told to park and walk in', async () => {
  const { nav, state, player, summary } = trip(null, road)
  state.cart = true
  const gym = { ...racing, name: 'Braun Gym', atWheel: false }
  nav.start(await nav.plan(gym, false, new AbortController().signal), true, { stay: true })
  player.x = 38
  nav.tick(100, 2, true)
  expect(summary()).toMatch(/^Park here and walk/)
})

test('a cart racer with no drive from here keeps the line, and is not told to get out', async () => {
  const { nav, state, player, summary } = trip(null, road)
  state.cart = true
  nav.start(await nav.plan(racing, false, new AbortController().signal), true, { stay: true })
  player.z = 300
  nav.tick(5000, 2, true)
  await settle()
  nav.tick(5100, 2, true)
  expect(nav.line).toBeDefined()
  expect(summary()).toMatch(/^Drive · /)
})

test('a cart racer who never had a drive is asked to find a road, not to get out', async () => {
  const { nav, state, summary } = trip(null, [])
  nav.resume(racing)
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  nav.tick(200, 2, true)
  expect(summary()).toBe('Drive back to a road')
})

test('a racer is never told to park and walk', async () => {
  const { nav, state, player, summary } = trip(null, road)
  state.cart = true
  nav.start(await nav.plan(racing, false, new AbortController().signal), true, { stay: true })
  player.x = 38
  nav.tick(100, 2, true)
  expect(summary()).toBe('Drive · 2 m')
})

test('a passenger keeps their own destination for later, without being given a drive', async () => {
  const { nav, state, summary } = trip({}, road)
  body.classList.add('cart-passenger')
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  nav.tick(5000, 2, true)
  expect(summary()).toBe('Riding along')
  expect(nav.destination).toBe(place)
  expect(nav.line).toBeUndefined()
  state.cart = false
  body.classList.remove('cart-passenger')
  nav.tick(6000, 0, false)
  expect(summary()).toBe('Finding a new path…')
})

test('off the line, another way is looked for no more often than every few seconds', async () => {
  const { nav, state, player, summary } = trip({}, road)
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  expect(nav.active.drive).toBe(true)
  player.z = 12
  nav.tick(5000, 2, true)
  await settle()
  const second = nav.active.original
  player.z = 24
  nav.tick(5100, 2, true)
  await settle()
  expect(nav.active.original).toBe(second)
  expect(summary()).not.toBe('Finding a drive…')
})

test('with no way from where the cart now is, the old line comes down', async () => {
  const { nav, state, player, summary } = trip({}, road)
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  player.z = 300
  nav.tick(5000, 2, true)
  await settle()
  nav.tick(5100, 2, true)
  expect(nav.line).toBeUndefined()
  expect(summary()).toBe('Park to walk there')
  expect(nav.destination).toBe(place)
})

test('without the cart\u2019s own rule, a gap only a bike fits is not driven', async () => {
  // A passage 1.66 m wide, as the bike's padded rule sees it.
  const world = { ground: () => 0, blocked: () => true, bikeBlocked: (x, z) => Math.abs(z) > 0.41 }
  const { nav, state, summary } = trip({}, road, { world })
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  expect(summary()).toBe('Park to walk there')
})

// Connected to a room, the rider keeps 82 cm from buildings, well past the
// cart's own 52 cm, so no margin is added to it.
test('in a room the rider\u2019s rule is used as it is', async () => {
  body.classList.add('room-joined')
  const world = { ground: () => 0, blocked: () => true, bikeBlocked: (x, z) => Math.abs(z) > 0.41 }
  const { nav, state, summary } = trip({}, road, { world })
  state.cart = true
  nav.tick(100, 2, true)
  await settle()
  nav.tick(200, 2, true)
  expect(summary()).toMatch(/^Drive · /)
})
