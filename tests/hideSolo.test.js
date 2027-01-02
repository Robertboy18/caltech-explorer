// Practice against computer players: paths, sight, rounds and scores.
import { afterEach, expect, test, vi } from 'vitest'
import { hide } from '../src/gameplay/hide/index'
import { pathfinder } from '../src/gameplay/hide/path'
import { canSee, practice } from '../src/gameplay/hide/cpu'
import { soloHide } from '../src/gameplay/hide/solo'
import { gamesUI } from '../src/gameplay/games'
import { areaFor, gait, scoreRound } from '../src/rules/hide'
import { fakeDoc, find } from './matchDomRig'
import * as T from 'three'

// Where each computer player's search for a way was headed.
const sought = vi.hoisted(() => [])
vi.mock('../src/gameplay/hide/path', async (original) => {
  const real = await original()
  return {
    ...real,
    pathfinder(options) {
      const ways = real.pathfinder(options)
      return { ...ways, seek: (from, to) => (sought.push(to), ways.seek(from, to)) }
    },
  }
})
vi.mock('../src/activities/huntSession', () => ({ huntSession: () => ({ active: false }) }))
vi.mock('../src/gameplay/exhibits', () => ({ cart: () => ({}), patrol: () => ({}), craft: () => ({}) }))
vi.mock('../src/app/ui', () => {
  const node = { querySelector: () => node }
  return { $: () => node, dialog: { close() {} }, icon: () => '', modal() {} }
})

const area = areaFor('linde')
const [cx, cz] = [area.x, area.z]
const open = () => false
const flat = () => 0
// The same numbers every run.
function seeded(seed = 1) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const box = (x0, x1, z0, z1) => (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1
const spots = [
  [-30, -20], [25, -15], [-10, 30], [35, 25], [-40, 10], [10, -40],
].map(([x, z], i) => ({ id: 'linde-' + i, x: cx + x, z: cz + z, kind: 'hedge' }))
const places = { base: [cx, cz, 0], gather: [cx + 3, cz, 0] }

function game(role, extra) {
  return practice({
    area, role, blocked: open, ground: flat, sees: () => true, spots, ...places,
    random: seeded(), ...extra,
  })
}
// Run `seconds` in frame-sized steps.
function run(match, seconds, player, each) {
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    match.step(0.05, player)
    each?.()
  }
}
const standing = (x, z) => ({ x, y: 0, z, yaw: 0, crouch: false })

test('a path goes round a wall and never through it', () => {
  const wall = box(cx - 0.3, cx + 0.3, cz - 12, cz + 12)
  const ways = pathfinder({ area, blocked: wall, ground: flat })
  const from = { x: cx - 6, z: cz }, to = { x: cx + 6, z: cz }
  const path = ways.path(from, to)
  expect(path.at(-1)).toEqual(to)
  let at = from
  for (const point of path) {
    const n = Math.ceil(Math.hypot(point.x - at.x, point.z - at.z) / 0.1)
    for (let i = 1; i <= n; i++)
      expect(wall(at.x + ((point.x - at.x) * i) / n, at.z + ((point.z - at.z) * i) / n)).toBe(false)
    at = point
  }
  expect(path.some((q) => Math.abs(q.z - cz) > 12)).toBe(true)
})

test('a long search is taken a slice at a time, so no frame stalls', () => {
  let calls = 0
  const ring = (x, z) => {
    calls++
    const d = Math.max(Math.abs(x - cx - 20), Math.abs(z - cz))
    return d > 4 && d < 5
  }
  const job = pathfinder({ area, blocked: ring, ground: flat })
    .seek({ x: cx, z: cz }, { x: cx + 20, z: cz })
  let steps = 0,
    most = 0,
    step
  do {
    const before = calls
    step = job.next()
    most = Math.max(most, calls - before)
    steps++
  } while (!step.done)
  expect(step.value).toBeNull()
  expect(steps).toBeGreaterThan(20)
  expect(most).toBeLessThan(6000)
})

test('there is no path into a closed yard, up a wall or out of the area', () => {
  const ring = (x, z) => {
    const d = Math.max(Math.abs(x - cx - 20), Math.abs(z - cz))
    return d > 4 && d < 5
  }
  const yard = pathfinder({ area, blocked: ring, ground: flat })
  expect(yard.path({ x: cx, z: cz }, { x: cx + 20, z: cz })).toBeNull()
  const terrace = pathfinder({ area, blocked: open, ground: (x) => (x > cx + 5 ? 3 : 0) })
  expect(terrace.path({ x: cx, z: cz }, { x: cx + 10, z: cz })).toBeNull()
  expect(yard.path({ x: cx, z: cz }, { x: cx + 90, z: cz })).toBeNull()
})

test('the computer seeker sees ahead, close enough and unobstructed', () => {
  const seeker = { x: 0, y: 0, z: 0, yaw: 0 }
  const yes = () => true
  const at = (x, z) => canSee(seeker, { x, y: 0, z }, yes, 'linde')
  expect(at(0, -10)).toBe(true)
  expect(at(0, -20.5)).toBe(false)
  expect(at(0, 10)).toBe(false)
  // Fifty degrees to each side.
  const turn = (deg) => at(10 * Math.sin((deg * Math.PI) / 180), -10 * Math.cos((deg * Math.PI) / 180))
  expect([turn(48), turn(-48), turn(53)]).toEqual([true, true, false])
  expect(canSee(seeker, { x: 0, y: 0, z: -10 }, () => false, 'linde')).toBe(false)
})

test('it counts at the base, then patrols at walking pace without walking through anything', () => {
  const walls = [
    box(cx - 2, cx + 2, cz - 20, cz - 8),
    box(cx + 8, cx + 9, cz - 25, cz + 25),
    box(cx - 30, cx - 5, cz + 12, cz + 13),
  ]
  const blocked = (x, z) => walls.some((wall) => wall(x, z))
  const match = game('hider', { blocked, sees: () => false })
  expect(match.start).toMatchObject({ x: cx + 3, z: cz })
  const player = standing(cx + 3, cz)
  const seeker = match.bots[0]
  run(match, 29.9, player)
  expect([seeker.x, seeker.z]).toEqual([cx, cz])
  expect(match.round(0).phase).toBe('hiding')
  let was = { x: seeker.x, z: seeker.z },
    far = 0,
    bad = 0,
    fast = 0
  run(match, 60, player, () => {
    if (blocked(seeker.x, seeker.z)) bad++
    if (Math.hypot(seeker.x - was.x, seeker.z - was.z) > gait.walk * 0.05 + 1e-6) fast++
    was = { x: seeker.x, z: seeker.z }
    far = Math.max(far, Math.hypot(seeker.x - cx, seeker.z - cz))
  })
  expect([bad, fast]).toEqual([0, 0])
  expect(far).toBeGreaterThan(20)
})

test('a hider in plain view is found after a reaction, and the round is scored', () => {
  let time = 0,
    first = null
  const match = game('hider', { sees: () => ((first ??= time), true) })
  const player = standing(cx + 3, cz)
  while (time < 210 && match.round(0).phase !== 'reveal') {
    match.step(0.05, player)
    time += 0.05
  }
  const found = match.found[1]
  expect(found).toMatchObject({ by: 2 })
  expect(found.at / 1000 - first).toBeGreaterThanOrEqual(0.7 - 0.051)
  const points = scoreRound({
    players: [1, 2], first: [2], found: match.found, seekFrom: 30000, end: found.at,
  })
  expect(match.round(0).result.map((r) => r.points)).toEqual(
    [points[1], points[2]].sort((a, b) => b - a),
  )
  expect(match.round(0).message.text).toBe('Quasar found you')
})

test('a hider never seen scores the whole time and the survivor bonus', () => {
  const match = game('hider', { sees: () => false })
  const player = standing(cx + 3, cz)
  run(match, 30 + 180.1, player)
  const round = match.round(0)
  expect(round).toMatchObject({ phase: 'reveal', role: 'hider', hiders: 1, total: 1 })
  expect(round.result).toEqual([
    { name: 'You', seeker: false, found: false, points: 28, you: true },
    { name: 'Quasar', seeker: true, found: false, points: 0, you: false },
  ])
  run(match, 12, player)
  expect(match.over).toBe(true)
})

test('computer hiders crouch at the listed spots while you are blindfolded', () => {
  const match = game('seeker')
  expect(match.bots.length).toBeGreaterThanOrEqual(3)
  expect(match.bots.length).toBeLessThanOrEqual(5)
  const at = match.bots.map((b) => spots.findIndex((s) => s.x === b.x && s.z === b.z))
  expect(at.every((i) => i >= 0)).toBe(true)
  expect(new Set(at).size).toBe(at.length)
  expect(match.bots.every((b) => b.crouch)).toBe(true)
  expect(match.start).toMatchObject({ x: cx, z: cz })
  expect(match.round(0)).toMatchObject({ phase: 'hiding', role: 'seeker', left: 30000, solo: true })
})

test('a hider takes its spot exactly, turned the way the spot says', () => {
  // Tucked closer to a wall than a walker keeps, as cover beside one is.
  const tight = spots.map((s) => ({ ...s, yaw: 1.2 }))
  const blocked = (x, z) => tight.some((s) => Math.hypot(x - s.x, z - s.z) < 0.5)
  const match = game('seeker', { spots: tight, blocked })
  for (const bot of match.bots) {
    expect(tight.some((s) => s.x === bot.x && s.z === bot.z)).toBe(true)
    expect(bot.yaw).toBe(1.2)
  }
})

test('without listed spots they hide at random places one could walk to', () => {
  const house = box(cx - 40, cx + 40, cz - 40, cz - 10)
  const match = game('seeker', { spots: [], blocked: house })
  const ways = pathfinder({ area, blocked: house, ground: flat })
  expect(match.bots.length).toBeGreaterThanOrEqual(3)
  for (const bot of match.bots) {
    expect(house(bot.x, bot.z)).toBe(false)
    expect(Math.hypot(bot.x - cx, bot.z - cz)).toBeLessThanOrEqual(area.r)
    expect(ways.path({ x: cx, z: cz }, bot)).not.toBeNull()
  }
})

test('a tag finds someone in reach, waits after a miss, and finding all ends it', () => {
  const match = game('seeker')
  const [first, ...rest] = match.bots
  const beside = (bot) => ({ x: bot.x, y: 0, z: bot.z + 2, yaw: 0, crouch: false })
  match.tag(beside(first))
  // Not while the others are still hiding.
  expect(match.found).toEqual({})
  run(match, 30, standing(cx, cz))
  match.tag(standing(cx, cz))
  expect(match.round(0).message.text).toMatch(/Nobody/)
  match.tag(beside(first))
  expect(match.found).toEqual({})
  run(match, 2.05, standing(cx, cz))
  match.tag(beside(first))
  expect(match.round(0).message.text).toBe('You found ' + first.name)
  expect(first.crouch).toBe(false)
  for (const bot of rest) {
    run(match, 0.1, standing(cx, cz))
    match.tag(beside(bot))
  }
  const round = match.round(0)
  expect(round.phase).toBe('reveal')
  expect(round.hiders).toBe(0)
  expect(round.result[0]).toMatchObject({ name: 'You', points: match.bots.length * 5 + 10 })
})

test('a tag does not reach through a wall', () => {
  const match = game('seeker', { sees: () => false })
  run(match, 30, standing(cx, cz))
  const [bot] = match.bots
  match.tag({ x: bot.x, y: 0, z: bot.z + 2, yaw: 0 })
  expect(match.found).toEqual({})
})

test('a quarter hint after a minute, whistles from two minutes', () => {
  const match = game('seeker')
  const player = standing(cx, cz)
  run(match, 30 + 59, player)
  expect(match.round(0).message).toBeNull()
  run(match, 1.1, player)
  expect(match.round(0).message.text).toMatch(/(north|south)-(west|east)/)
  run(match, 59, player)
  expect(match.round(0).whistle).toBeNull()
  run(match, 1.1, player)
  const first = match.round(0).whistle
  expect(Math.abs(first.turn)).toBeLessThanOrEqual(Math.PI)
  run(match, 20, player)
  expect(match.round(0).whistle.key).not.toBe(first.key)
})

test('one it can see but cannot reach is not searched for over and over', () => {
  const yard = { x: cx, z: cz - 12 }
  const ring = (x, z) => {
    const d = Math.max(Math.abs(x - yard.x), Math.abs(z - yard.z))
    return d > 4 && d < 5
  }
  const match = game('hider', { blocked: ring })
  const inside = standing(yard.x, yard.z)
  run(match, 30, inside)
  sought.length = 0
  run(match, 40, inside)
  const near = (to) => Math.hypot(to.x - yard.x, to.z - yard.z) < 1
  expect(sought.filter(near)).toHaveLength(1)
  // Once they come out it goes after them again.
  run(match, 10, standing(cx + 2, cz - 6))
  expect(match.found[1]).toBeDefined()
})

// A stair rising east from the gather point's side to a walkway 3 m up. The
// flight is a wall to the pathfinder, as Catalina's are.
const flight = box(cx + 8.4, cx + 14, cz - 0.8, cz + 0.8)
const upTheStair = [[cx + 8, 0, cz], [cx + 14, 3, cz]]
// The visitor walks through [x, y, z] points while the round runs.
function stroll(match, from, points) {
  let at = from
  for (const [x, y, z] of points) {
    const start = at
    const n = Math.ceil(Math.hypot(x - start.x, y - start.y, z - start.z) / (gait.walk * 0.05))
    for (let i = 1; i <= n; i++) {
      const k = i / n
      at = {
        ...start,
        x: start.x + (x - start.x) * k,
        y: start.y + (y - start.y) * k,
        z: start.z + (z - start.z) * k,
      }
      match.step(0.05, at)
    }
  }
  return at
}
// Run on, noting how high the seeker gets and the longest stride it takes.
function watch(match, seconds, player, done = () => false) {
  const [bot] = match.bots
  const seen = { highest: 0, longest: 0 }
  for (let t = 0; t < seconds && !done(bot); t += 0.05) {
    const { x, y, z } = bot
    match.step(0.05, player)
    seen.highest = Math.max(seen.highest, bot.y)
    seen.longest = Math.max(seen.longest, Math.hypot(bot.x - x, bot.y - y, bot.z - z))
  }
  return seen
}

test('it climbs the stair the visitor took, and tags them up there', () => {
  const match = game('hider', { blocked: flight })
  // Up the stair and back along a walkway, to stand right over its foot.
  const at = stroll(match, standing(cx + 3, cz), [
    ...upTheStair, [cx + 14, 3, cz - 1.4], [cx + 8, 3, cz - 1.4], [cx + 8, 3, cz],
  ])
  const seen = watch(match, 180, at, () => match.found[1])
  expect(match.found[1]).toBeDefined()
  // Not from the court: it had to get within a floor of them first.
  expect(seen.highest).toBeGreaterThan(0.5)
  expect(match.bots[0].y).toBeGreaterThanOrEqual(0.5)
  expect(seen.longest).toBeLessThanOrEqual(gait.run * 0.05 + 1e-6)
})

test('up a stair, a walkway within the reach of a tag is still a floor away', () => {
  const match = game('hider', { blocked: flight })
  // 2.4 m up is inside a tag's 2.5 m, but its floor is in the way.
  const at = stroll(match, standing(cx + 3, cz), [
    [cx + 8, 0, cz], [cx + 14, 2.4, cz], [cx + 14, 2.4, cz - 1.4], [cx + 8, 2.4, cz - 1.4],
    [cx + 8, 2.4, cz],
  ])
  watch(match, 180, at, () => match.found[1])
  expect(match.found[1]).toBeDefined()
  expect(at.y - match.bots[0].y).toBeLessThan(1.4)
})

test('having lost them up there, it comes down the way it went up', () => {
  let sight = true
  const match = game('hider', { blocked: flight, sees: () => sight })
  const at = stroll(match, standing(cx + 3, cz), [...upTheStair, [cx + 14, 3, cz - 20]])
  const up = watch(match, 180, at, (bot) => bot.y > 1)
  expect(up.highest).toBeGreaterThan(1)
  sight = false
  const down = watch(match, 30, at, (bot) => bot.y === 0)
  expect(match.bots[0].y).toBe(0)
  expect(down.longest).toBeLessThanOrEqual(gait.run * 0.05 + 1e-6)
  expect(match.found[1]).toBeUndefined()
})

// The wiring: the games menu, the figures and the shared round.

let solo
afterEach(() => {
  solo?.stop()
  solo = undefined
  vi.unstubAllGlobals()
})

function wired(extra) {
  const doc = fakeDoc()
  const create = doc.createElement
  doc.createElement = (tag) =>
    Object.assign(create(tag), { style: { setProperty() {} } })
  const hud = doc.createElement('div')
  doc.querySelector = (key) =>
    key === '#hud' ? hud : [...doc.body.children].find((n) => '#' + n.id === key) ?? null
  vi.stubGlobal('document', doc)
  let time = 0
  vi.spyOn(performance, 'now').mockImplementation(() => time)
  const scene = new T.Scene()
  const p = { x: 0, z: 0, yaw: 0, pitch: 0 }
  const api = {
    scene,
    ground: flat,
    p,
    cam: new T.PerspectiveCamera(),
    blocked: open,
    place: vi.fn((pose) => {
      Object.assign(p, { x: pose.x, z: pose.z, yaw: pose.yaw })
    }),
    modal: vi.fn((title) => {
      doc.body.replaceChildren()
      const slot = doc.createElement('div')
      slot.id = 'hideSetup'
      doc.body.append(slot)
      api.title = title
    }),
    data: {
      spots: { areas: { linde: { ...places, spots } } },
      sight: {},
    },
    ...extra,
  }
  solo = soloHide(api)
  return {
    api, doc, scene, p,
    frame(seconds) {
      for (let i = 0; i < seconds * 10; i++) {
        time += 100
        hide.tick(time, 0.1)
      }
    },
  }
}

test('the games menu offers an area and either side', async () => {
  const t = wired()
  solo.setup()
  const slot = t.doc.body.children[0]
  expect(t.api.title).toBe('Hide-and-seek')
  const side = (name) =>
    find(slot, (n) => n.tagName === 'BUTTON' && n.textContent.startsWith(name))
  expect(side('You seek')).toBeDefined()
  expect(find(slot, (n) => n.tagName === 'SELECT').getAttribute('aria-label')).toBe('Area')
  await side('You hide').onclick()
  expect(hide.round()).toMatchObject({ solo: true, role: 'hider', phase: 'hiding' })
  expect(t.api.place).toHaveBeenCalledWith(
    expect.objectContaining({ x: cx + 3, z: cz, room: '', pitch: 0 }),
  )
})

test('practice draws the computer players, and quitting puts everything back', async () => {
  const t = wired()
  await solo.begin('linde', 'seeker')
  t.frame(1)
  expect(t.scene.children.length).toBeGreaterThanOrEqual(3)
  expect(hide.blind()).toBe(true)
  hide.round().quit()
  expect(hide.round()).toBeNull()
  expect(t.scene.children).toHaveLength(0)
  expect(hide.restricted()).toBe(false)
})

test('practice ends by itself after the results', async () => {
  const t = wired()
  await solo.begin('linde', 'hider')
  t.p.x = cx + 3
  t.frame(30 + 180 + 13)
  expect(hide.round()).toBeNull()
  expect(t.scene.children).toHaveLength(0)
})

test('practice reads the campus spots and sight survey when it starts', async () => {
  const t = wired({ data: undefined })
  await solo.begin('linde', 'seeker')
  t.frame(1)
  expect(hide.round()).toMatchObject({ role: 'seeker', phase: 'hiding', solo: true })
  expect(t.scene.children.length).toBeGreaterThanOrEqual(3)
})

test('quitting while the files load leaves nothing behind', async () => {
  const t = wired()
  const starting = solo.begin('linde', 'seeker')
  solo.stop()
  await starting
  expect(hide.round()).toBeNull()
  expect(t.scene.children).toHaveLength(0)
  expect(t.api.place).not.toHaveBeenCalled()
})

// Ending the other games is how a round takes hold, so that must leave practice
// running. Picking another game is what ends it.
test('the games menu opens practice, and only another game ends it', () => {
  const practising = { setup: vi.fn(), stop: vi.fn() }
  const games = gamesUI({
    p: {}, guide: { go() {} }, replay: { stop() {} }, rooms: {}, sky: {}, hide: practising,
  })
  games.open(9)
  expect(practising.setup).toHaveBeenCalled()
  games.stop()
  expect(practising.stop).not.toHaveBeenCalled()
  games.open(3)
  expect(practising.stop).toHaveBeenCalled()
  practising.stop.mockClear()
  games.endPractice()
  expect(practising.stop).toHaveBeenCalled()
})

test('practice waits while a menu is open', async () => {
  const t = wired()
  await solo.begin('linde', 'hider')
  t.frame(1)
  const before = hide.round().left
  const look = t.doc.querySelector
  t.doc.querySelector = (key) => (key === 'dialog[open]' ? {} : look(key))
  t.frame(20)
  expect(hide.round().left).toBe(before)
  t.doc.querySelector = look
  t.frame(1)
  expect(hide.round().left).toBeLessThan(before)
})

test.each([
  ['on the ground', undefined, 'watching'],
  ['up on a walkway', () => 3, 'hider'],
])('practice judges a hider %s from where their feet are', async (_, height, role) => {
  const t = wired({ height })
  await solo.begin('linde', 'hider')
  // Beside where the seeker counts, and thirty seconds later still there.
  Object.assign(t.p, { x: cx + 0.5, z: cz })
  t.frame(36)
  expect(hide.round().role).toBe(role)
})
