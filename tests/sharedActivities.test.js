import { test, expect, vi } from 'vitest'
import { quakes } from '../src/gameplay/quakes'
import { activities } from '../src/together/activities'
import {
  createActivities,
  activityAction,
  tickActivities,
  runnerPose,
  activityJump,
  releaseActivities,
} from '../rooms/activities'
import { sprintPoint } from '../src/rules/sprint'
import { spots, depot } from '../src/rules/relay'

// Just enough of the page for the replay's menu and panel.
const page = vi.hoisted(() => {
  const nodes = new Map()
  const node = (key) => {
    if (!nodes.has(key)) nodes.set(key, { value: '1' })
    return nodes.get(key)
  }
  return { nodes, node }
})
vi.mock('../src/app/ui', () => ({
  $: page.node, dialog: { open: true, close() {} }, icon: () => '', modal() {},
}))

function fixture() {
  const a = createActivities()
  const player = (id) => ({ id, pose: { x: 35, z: 93, mode: 0, y: 1, room: '' } })
  const p = player(1),
    q = player(2)
  const s = { host: 1, players: [p, q], world: { motion: { falls: {} }, activities: a } }
  const send = (actor, action, time = 0, details = {}) =>
    activityAction(s, actor, { action, ...details }, time)
  const tick = (now) => tickActivities(s, now)
  return { p, q, a, s, send, tick }
}

test('a launch has one pilot and the same bounded result even if the pilot leaves', () => {
  const { p, q, a, s, send, tick } = fixture()
  const launch = { game: 'rocket', settings: [1, 1, 1] }
  expect(send(p, 'start', 0, { ...launch, settings: [1, 2, 9] })).toBe(false)
  expect(send(p, 'start', 1000, launch)).toBe(true)
  expect(send(q, 'start', 1000, launch)).toBe(false)
  expect(send(q, 'end', 1200, { game: 'rocket', start: 1000 })).toBe(false)
  releaseActivities(s, p, 1500)
  const { land, peak } = a.rocket
  expect(tick(land - 1)).toBe(false)
  expect(tick(land)).toBe(true)
  expect(a.results.rocket).toMatchObject({ id: 1, start: 1000 })
  expect(a.results.rocket.message).toContain(peak.toFixed(1))
  expect(a.rocket).toBeNull()
})

test('the gym uses the authoritative meter and scores at landing, once per ball', () => {
  const { p, q, a, send, tick } = fixture()
  expect(send(p, 'start', 0, { game: 'hoops' })).toBe(false)
  p.pose.room = q.pose.room = '003'
  expect(send(p, 'start', 0, { game: 'hoops' })).toBe(true)
  for (let i = 0; i < 5; i++) {
    const now = i * 2000 + 760
    expect(send(q, 'shoot', now, { start: 0 })).toBe(false)
    expect(send(p, 'shoot', now, { start: 0, power: 0 })).toBe(true)
    expect(send(p, 'shoot', now + 100, { start: 0 })).toBe(false)
    expect(a.hoops.ball.power).toBeCloseTo(0.76)
    expect(a.hoops.points).toBe(i)
    expect(tick(now + 1300)).toBe(true)
  }
  expect(a.results.hoops.message).toContain('5 of 5')
  expect(a.hoops).toBeNull()
})

test('race time, stride and progress are reproducible after snapshot restore', () => {
  const { p, q, s, a, send, tick } = fixture()
  expect(send(p, 'start', 0, { game: 'sprint' })).toBe(false)
  Object.assign(p.pose, sprintPoint(0))
  expect(send(p, 'start', 0, { game: 'sprint' })).toBe(true)
  const restored = JSON.parse(JSON.stringify(s))
  expect(runnerPose(restored, p, 3010)).toEqual(runnerPose(s, p, 3010))
  expect(runnerPose(s, q, 3010)).toBeUndefined()
  expect(send(p, 'stride', 5, { start: 0 })).toBe(true)
  expect(a.results.sprint.message).toMatch(/False start/)
  expect(send(p, 'start', 20, { game: 'sprint' })).toBe(true)
  expect(send(p, 'stride', 400, { start: 0 })).toBe(false)
  expect(send(q, 'stride', 3020, { start: 20 })).toBe(false)
  for (let now = 3020; now < 18000 && a.sprint; now += 500) {
    send(p, 'stride', now, { start: 20 })
    if (!a.sprint) break
    expect(send(p, 'stride', now + 15, { start: 20 })).toBe(false)
    if (now === 6020) expect(runnerPose(s, p, now).x).toBeGreaterThan(p.pose.x + 10)
    tick(now + 100)
  }
  expect(a.results.sprint.message).toMatch(/Under 13/)
})

test('jumping away cancels a recovered cart, walking the route awards the owner', () => {
  const { p, a, s, send, tick } = fixture()
  expect(send(p, 'start', 0, { game: 'hunt' })).toBe(true)
  ;[p.pose.x, p.pose.z] = spots[a.hunt.spot]
  expect(tick(3000)).toBe(true)
  expect(a.hunt.carrying).toBe(true)
  expect(activityJump(s, p, 3100)).toBe(true)
  expect(a.results.hunt.message).toMatch(/changing locations/)
  Object.assign(p.pose, { x: 35, z: 93 })
  expect(send(p, 'start', 4000, { game: 'hunt' })).toBe(true)
  ;[p.pose.x, p.pose.z] = spots[a.hunt.spot]
  tick(12000)
  ;[p.pose.x, p.pose.z] = depot
  expect(tick(48000)).toBe(true)
  expect(a.results.hunt.message).toMatch(/Back at Fleming/)
})

test('room traditions and seismic playback follow their deadlines independently', () => {
  const { a, p, q, tick, send } = fixture()
  expect(send(p, 'lights')).toBe(true)
  expect(send(q, 'lights')).toBe(true)
  expect(a.lights).toBe(2)
  expect(send(p, 'pumpkin')).toBe(true)
  expect(send(q, 'pumpkin', 200)).toBe(false)
  expect(send(q, 'quake', 500, { index: 3 })).toBe(false)
  expect(send(q, 'quake', 500, { index: 1 })).toBe(true)
  expect(send(p, 'quake', 600, { index: 2 })).toBe(false)
  tick(10000)
  expect(a.drop).toBeNull()
  expect(a.quake).toEqual({ index: 1, start: 500, id: 2 })
  tick(40500)
  expect(a.quake).toBeNull()
  expect(createActivities().lights).toBe(0)
})

test('simultaneous board, lab and stack actions apply to the shared instruments', () => {
  const { p, q, a, send } = fixture()
  expect(send(p, 'board', 0, { row: 1, bit: 3 })).toBe(false)
  for (const n of [32, 4, 2]) send(p, 'board', 0, { row: 0, bit: n })
  for (const n of [32, 8, 4, 2, 1]) send(q, 'board', 0, { row: 1, bit: n })
  expect(a.results.board.id).toBe(q.id)
  for (const i of [0, 1, 2]) send(i === 1 ? p : q, 'stack', 0, { stage: 0, index: i })
  expect(send(p, 'stack', 1, { stage: 0, next: true })).toBe(true)
  expect(a.stack.stage).toBe(1)
  expect(send(q, 'stack', 2, { stage: 0, index: 1 })).toBe(false)
  expect(send(q, 'optics', 3, { line: 1, travel: 500 })).toBe(false)
  expect(send(q, 'optics', 4, { line: 1, travel: 133, check: true })).toBe(true)
  expect(send(p, 'optics', 5, { line: 1, travel: 266, check: true })).toBe(true)
  expect(a.optics.stage).toBe(2)
  expect(a.results.optics.id).toBe(p.id)
})

test('field-note answers require the correct zone and stay personal', () => {
  const { p, a, send } = fixture()
  const answer = { chapter: 0, index: 0, choice: 1 }
  expect(send(p, 'clue', 0, answer)).toBe(false)
  Object.assign(p.pose, { x: -22, z: -119 })
  expect(send(p, 'clue', 1, answer)).toBe(true)
  expect(a.results.clues).toEqual({ id: p.id, message: 'Found Beckman Auditorium' })
})

test('both games menus use the same Ditch Day controls, including the host-only transition', async () => {
  const { lobby, enter, handle } = await import('../rooms/state')
  const s = lobby(crypto.randomUUID(), 0)
  const p = enter(s, s.key, null, 0),
    q = enter(s, s.key, null, 0)
  const send = (actor, action) => handle(s, actor, action, 1)
  send(p, { type: 'start', game: 'lights' })
  send(p, { type: 'press', index: 0 })
  send(q, { type: 'activity', action: 'stack', stage: 0, index: 1 })
  send(q, { type: 'press', index: 2 })
  expect(s.world.activities.stack.values).toEqual([1, 1, 1, 1, 1])
  expect(s.game.done).toBe(true)
  const next = { type: 'activity', action: 'stack', stage: 0, next: true }
  expect(send(q, next)).toBeUndefined()
  expect(send(p, next)).toMatchObject({ save: true })
  expect(s.world.activities.stack).toMatchObject({ stage: 1, values: s.game.values })
})

test('the room host can stop another visitor\u2019s replay for everyone', async () => {
  const views = []
  const keep = { share: (view) => views.push(view) }
  const shared = activities({ games: keep, customs: { share() {} }, replay: { share() {} } })
  shared.sync({ activities: createActivities() }, 1, [], true)
  shared.sync({ activities: createActivities() }, 1, [], false)
  expect(views.map((view) => view.host)).toEqual([true, false])

  const choice = {}
  vi.stubGlobal('document', { querySelectorAll: () => [choice] })
  const recording = { mag: 5, title: 'Test', date: '2020', km: 1, pga: 1, maxD: 1, rate: 50 }
  const replay = quakes([recording], async () => [[0, 0, 0, 0, 0, 0]])
  // Somebody else starts it; follow it from the menu, as host or as a guest.
  const follow = async (host) => {
    const send = vi.fn()
    replay.share(null)
    replay.share({
      id: 1, host, send, now: () => 0, data: { quake: { id: 2, index: 0, start: Number(host) } },
    })
    await new Promise((done) => setTimeout(done))
    page.node('#quakes').onclick()
    choice.onclick()
    return { send, panel: page.node('#activity').innerHTML }
  }
  try {
    const hosting = await follow(true)
    expect(hosting.panel).toContain('Stop for everyone')
    // Closing the panel only stops following.
    page.node('#stop').onclick()
    expect(hosting.send).not.toHaveBeenCalled()
    page.node('#stopAll').onclick()
    expect(hosting.send).toHaveBeenCalledWith('endQuake')
    expect((await follow(false)).panel).not.toContain('Stop for everyone')
  } finally {
    vi.unstubAllGlobals()
  }
})
