import { Scene } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { friendship, friends } from '../src/gameplay/friends'
import { friendPoints } from '../src/map/friendPins'
import { atlasPositions } from '../src/map/mapPins'
import { chat, friendLines, student, studentCount } from '../src/gameplay/students'
import { walkers } from '../src/gameplay/walkers'

afterEach(() => vi.unstubAllGlobals())

function befriend(id) {
  const state = friendship(id)
  state.discuss('coffee')
  state.discuss('pond')
  state.set(true)
  return state
}

test('the friends list follows friendships made and ended on this device', () => {
  expect([...friends(studentCount)]).toEqual([])
  const maya = befriend(40)
  befriend(42)
  expect([...friends(studentCount)]).toEqual([40, 42])
  maya.set(false)
  expect([...friends(studentCount)]).toEqual([42])
  friendship(42).set(false)
})

test('friends saved on an earlier visit are listed on the next one', async () => {
  const saved = new Map([
    ['caltech-friendship-3', JSON.stringify({ topics: ['coffee', 'pond'], friend: true })],
    ['caltech-friendship-4', JSON.stringify({ topics: ['coffee', 'pond'], friend: false })],
    ['caltech-friendship-900', JSON.stringify({ topics: ['coffee', 'pond'], friend: true })],
  ])
  vi.stubGlobal('localStorage', {
    getItem: (k) => saved.get(k) ?? null,
    setItem: (k, v) => saved.set(k, v),
  })
  vi.resetModules()
  const later = await import('../src/gameplay/friends')
  expect([...later.friends(studentCount)]).toEqual([3])
})

test('a friend has a line of their own for each subject and a different hello on the next visit', () => {
  const catchUps = Array.from({ length: 8 }, (_, id) => friendLines(id, 0, false).line)
  expect(new Set(catchUps).size).toBe(8)
  for (const line of catchUps) expect(line).toMatch(/\S/)
  // Students who share a subject share its story.
  expect(friendLines(8, 0, false).line).toBe(catchUps[0])
  // Every other visit falls back to the day's usual small talk.
  expect(friendLines(0, 1, false).line).toBeUndefined()
  expect(friendLines(0, 0, false).welcome).not.toBe(friendLines(0, 1, false).welcome)
  const walking = friendLines(0, 0, true).welcome
  expect(walking).toBe(friendLines(5, 3, true).welcome)
  expect(walking).not.toBe(friendLines(0, 0, false).welcome)
})

test('only a friend is greeted as one in the conversation', () => {
  vi.stubGlobal('document', { querySelector: () => ({}), querySelectorAll: () => [] })
  const talk = (person) => {
    let html
    chat(person, (_, body) => {
      html = body
    })
    return html
  }
  const stranger = student(50)
  expect(talk(stranger)).toContain('Hey, I’m ' + stranger.name)
  const friend = student(51)
  befriend(51)
  const first = talk(friend)
  const { welcome, line } = friendLines(51, 0, false)
  expect(first).toContain(welcome)
  expect(first).toContain(line)
  expect(first).not.toContain('Hey, I’m')
  expect(talk(friend)).toContain(friendLines(51, 1, false).welcome)
  friendship(51).set(false)
})

test('friends appear where they stand on the maps and point the way from the minimap rim', () => {
  const places = { 1: { x: 32, z: -64 }, 2: { x: 400, z: 0 }, 4: { x: 0, z: -300 } }
  const where = (id) => places[id]
  const name = (id) => 'Friend ' + id
  const mini = { x: 0, z: 0, r: 128, mini: true }
  const near = friendPoints([1, 2, 3, 4], where, mini, name, 0.04)
  expect(near).toHaveLength(3)
  expect(near[0]).toMatchObject({ x: 0.625, z: 0.25, names: ['Friend 1'] })
  expect(near[0].angle).toBeUndefined()
  // East and north of the view: held on the rim with a bearing.
  expect(near[1]).toMatchObject({ x: 1, z: 0.5, names: ['Friend 2'] })
  expect(near[1].angle).toBeCloseTo(Math.PI / 2)
  expect(near[2]).toMatchObject({ x: 0.5, z: 0, names: ['Friend 4'] })
  expect(near[2].angle).toBeCloseTo(0)
  // The full map shows only friends inside the frame.
  const atlas = friendPoints([1, 2, 3, 4], where, { x: 0, z: 0, r: 128 }, name, 0.04)
  expect(atlas.map((p) => p.names)).toEqual([['Friend 1']])
})

test('friends standing together share one pin', () => {
  const where = (id) => ({ x: id, z: 0 })
  const pins = friendPoints([1, 2, 60], where, { x: 0, z: 0, r: 128 }, (id) => 'F' + id, 0.04)
  expect(pins.map((p) => p.names)).toEqual([['F1', 'F2'], ['F60']])
})

test('a friend’s name tag keeps clear of a teammate’s pin and tag beside it', () => {
  const friend = [{ x: 110, y: 100, width: 70 }]
  const alone = atlasPositions(friend, 400)[0].dy
  expect(Math.abs(alone)).toBe(25)
  // A teammate stands 6 px away with a tag where the friend's would go.
  const teammate = [
    { left: 107, right: 125, y: 100 + alone, clearance: 25 },
    { left: 116, right: 190, y: 100 + alone * 2, clearance: 32 },
  ]
  const { dx, dy } = atlasPositions(friend, 400, teammate)[0]
  for (const taken of teammate) {
    if (110 + dx < taken.right && 180 + dx > taken.left)
      expect(Math.abs(100 + dy - taken.y)).toBeGreaterThanOrEqual(taken.clearance)
  }
  expect(Math.abs(dy)).toBeGreaterThanOrEqual(25)
})

test('the campus reports where a walker is and omits anyone who has gone home', () => {
  const routes = [
    { x: 100, z: 0, dx: 1, dz: 0, length: 10 },
    { x: 200, z: 0, dx: 1, dz: 0, length: 10 },
    { x: 300, z: 0, dx: 1, dz: 0, length: 10 },
  ]
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, () => 0, () => false, undefined, routes)
  const player = { x: -22, z: -26, yaw: 0 }
  expect(tick.where(0)).toBeUndefined()
  const { friend } = tick(0, player, false, 9, player, {})
  expect(tick.where(friend.id)).toEqual({ x: friend.X, z: friend.Z })
  expect(tick.where(1)).toMatchObject({ x: expect.any(Number), z: expect.any(Number) })
  expect(tick.where(99)).toBeUndefined()
  // Late at night most of the students leave the paths.
  tick(50, player, false, 23, { x: 5000, z: 5000 }, {})
  const home = [0, 1, 2, 3].filter((id) => !tick.where(id))
  expect(home.length).toBeGreaterThan(0)
  expect(home.length).toBeLessThan(4)
})

test('a shared room reports the same walkers and night absences as solo play', () => {
  const routes = [
    { x: 100, z: 0, dx: 1, dz: 0, length: 10 },
    { x: 200, z: 0, dx: 1, dz: 0, length: 10 },
    { x: 300, z: 0, dx: 1, dz: 0, length: 10 },
  ]
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, () => 0, () => false, undefined, routes)
  const player = { x: -22, z: -26, yaw: 0 }
  const everyone = () => [0, 1, 2, 3].map((id) => !!tick.where(id))
  tick(0, player, false, 23, { x: 5000, z: 5000 }, {})
  const soloNight = everyone()
  tick.multiplayer({ period: 0, hour: 9, students: {} })
  expect(tick.where(0)).toBeUndefined()
  tick(50, player, false, 9, player, {})
  expect(everyone()).toEqual([true, true, true, true])
  expect(tick.where(0)).toMatchObject({ x: expect.any(Number), z: expect.any(Number) })
  tick.multiplayer({ period: 3, hour: 23, students: {} })
  tick(100, player, false, 9, player, {})
  expect(everyone()).toEqual(soloNight)
  expect(soloNight).toContain(false)
})

test('a stale conversation merges topics without restoring a removed friend', async () => {
  const records = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k) => records.get(k),
    setItem: (k, v) => records.set(k, v),
  })
  const open = befriend(12)
  const other = friendship(12)
  other.discuss('field')
  other.set(false)
  open.discuss('ghost')
  const saved = JSON.parse(records.get('caltech-friendship-12'))
  expect(saved.friend).toBe(false)
  expect(saved.topics).toEqual(['coffee', 'pond', 'field', 'ghost'])
  expect(open.friend).toBe(false)
})

test('a failed write overrides stale reads until saving works again', () => {
  let saved = JSON.stringify({ topics: ['coffee', 'pond'], friend: false })
  const store = { getItem: () => saved, setItem: () => { throw Error('quota') } }
  vi.stubGlobal('localStorage', store)
  friendship(13).set(true)
  expect(friendship(13).friend).toBe(true)
  expect(friends(studentCount).has(13)).toBe(true)
  store.setItem = (_, v) => { saved = v }
  friendship(13).discuss('project')
  expect(JSON.parse(saved)).toEqual({ topics: ['coffee', 'pond', 'project'], friend: true })
  friendship(13).set(false)
})

test('a crowded map keeps a caption close to its pin or waits for zoom', () => {
  const pin = { x: 140, y: 150, width: 76 }
  const obstacle = { left: 136, right: 144, y: 150, clearance: 95 }
  expect(atlasPositions([pin], 300, [obstacle])[0]).toEqual({ dx: 15, dy: 0 })
  expect(atlasPositions([pin], 300, [{ ...obstacle, left: 0, right: 300 }])[0]).toBeUndefined()
})
