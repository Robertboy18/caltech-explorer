import { test, expect } from 'vitest'
import { Scene } from 'three'
import { paceRoute, rejoinPhase, turnout } from '../src/gameplay/stroll'
import { walkers } from '../src/gameplay/walkers'
import { greeting } from '../src/gameplay/students'

test.each([0, 1, 4, 25])(
  'walker %i slows, turns without snapping and stays on the checked segment',
  (id) => {
    const walker = { id, phase: 0.13, speed: 1.34 }
    let prev,
      rest = 0,
      turns = 0
    for (let i = 0; i < 960; i++) {
      const step = (i * walker.speed) / 20
      const here = paceRoute(walker, step, 6)
      expect(here.u).toBeGreaterThanOrEqual(1)
      expect(here.u).toBeLessThanOrEqual(5)
      if (prev) {
        const angle = here.rotation - prev.rotation
        expect(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)))).toBeLessThan(0.41)
        expect(Math.abs(here.u - prev.u)).toBeLessThanOrEqual(0.068)
        if (here.reverse !== prev.reverse) turns++
      }
      expect(here.pace).toBeGreaterThanOrEqual(0)
      expect(here.pace).toBeLessThanOrEqual(1)
      if (here.pace === 0) rest++
      prev = here
    }
    expect(turns).toBeGreaterThan(4)
    if (id === 1) expect(rest).toBeGreaterThan(20)
  },
)
test('cannon helpers can return to either end of their footway or anywhere between', () => {
  for (const length of [6, 13, 50])
    for (const u of [1, 1.01, 1.29, 3, length - 1.066, length - 1]) {
      const p = { id: 1, speed: 1.32 }
      for (const step of [0, 4.3, 1795]) {
        p.phase = rejoinPhase(p, step, length, u)
        expect(paceRoute(p, step, length).u).toBeCloseTo(u, 5)
      }
    }
})
const out = (hour, moved = false) =>
  Array.from({ length: 80 }, (_, id) => turnout(id, 0, moved, hour)).filter(Boolean).length

test('the whole crowd is out through the working day', () => {
  for (const hour of [10, 11, 12, 13, 14, 15, 16]) expect(out(hour), hour).toBe(80)
})
test('the crowd fills in through the morning and thins to a few overnight', () => {
  for (let hour = 4; hour < 10; hour++) expect(out(hour + 1), hour).toBeGreaterThan(out(hour))
  for (let hour = 16; hour < 23; hour++) expect(out(hour + 1), hour).toBeLessThan(out(hour))
  // The sky panel's Night preset.
  expect(out(21)).toBeLessThan(40)
  expect(out(2)).toBeLessThan(10)
  expect(out(2)).toBeGreaterThan(2)
})
test('nobody swaps places with somebody else as the crowd grows', () => {
  const hours = [...Array(24).keys()].sort((a, b) => out(a) - out(b))
  for (let i = 1; i < 24; i++)
    for (let id = 0; id < 80; id++)
      if (turnout(id, 0, false, hours[i - 1])) expect(turnout(id, 0, false, hours[i])).toBe(true)
})
test('the Mall meeting stays all night, and students heading home are likelier to be out', () => {
  for (let hour = 0; hour < 24; hour++) expect(turnout(0, 3, false, hour)).toBe(true)
  expect(out(23, true)).toBeGreaterThan(out(23))
})
// A room server that sends no hour keeps its own, older rule.
test('the late schedule keeps the Mall meeting and the shifted housing paths', () => {
  const count = (period, moved) =>
    Array.from({ length: 80 }, (_, id) => turnout(id, period, moved)).filter(Boolean).length
  expect(count(0, false)).toBe(80)
  expect(count(2, false)).toBe(80)
  expect(count(3, false)).toBeLessThan(65)
  expect(count(3, false)).toBeGreaterThan(43)
  expect(count(3, true)).toBe(80)
  expect(turnout(0, 3, false)).toBe(true)
})
// One walker on a short footway, watched from beside it.
function lonely() {
  const tick = walkers(
    new Scene(),
    {
      buildings: [],
      paths: [
        [
          [
            [280, -310],
            [294, -310],
          ],
          null,
          'footway',
        ],
      ],
    },
    () => 0,
    () => false,
  )
  const p = { x: 292, z: -310, yaw: 0 }
  const find = (hour, time, eye = p) => tick(time, eye, false, hour, p, {}, 0, 'none').friend
  return { tick, find, far: { x: 20, z: 10 } }
}
test('a nearby walker stays visible across schedule changes and can finish out of view', () => {
  const { find } = lonely()
  expect(find(15, 0)?.id).toBe(1)
  expect(find(21, 50)?.id).toBe(1)
  find(21, 100, { x: 20, z: 10 })
  expect(find(21, 150)).toBeFalsy()
  find(10, 200, { x: 20, z: 10 })
  expect(find(10, 250)?.id).toBe(1)
})
test('nobody appears in front of you as the morning fills in', () => {
  const { find, far } = lonely()
  expect(find(2, 0)).toBeFalsy()
  expect(find(10, 50)).toBeFalsy()
  find(10, 100, far)
  expect(find(10, 150)?.id).toBe(1)
})
test('setting the time by hand changes the crowd at once', () => {
  const { tick, find } = lonely()
  expect(find(15, 0)?.id).toBe(1)
  tick.retime()
  expect(find(21, 50)).toBeFalsy()
  tick.retime()
  expect(find(14, 100)?.id).toBe(1)
})
test('a student who first comes out where somebody is passing has a place to stand', () => {
  // The Mall crossing runs along z = -26, and this footway cuts across it.
  const data = { buildings: [], paths: [[[[-22, -30], [-22, 50]], null, 'footway']] }
  const nobody = { x: 900, z: 900, yaw: 0 }
  let met = 0
  for (let time = 0; time < 400000; time += 200) {
    const tick = walkers(new Scene(), data, () => 0, () => false)
    // Indoors at 7, then out at 10: both fall in the same daily shift.
    tick(time - 100, nobody, false, 7, nobody, {}, 0, 'none')
    expect(tick.where(1)).toBeUndefined()
    tick.retime()
    tick(time, nobody, false, 10, nobody, {}, 0, 'none')
    const a = tick.where(0),
      b = tick.where(1)
    expect(b, `at ${time}`).toBeDefined()
    if (Math.hypot(a.x - b.x, a.z - b.z) < 0.6) met++
  }
  // They do cross, so the case above was really tried.
  expect(met).toBeGreaterThan(0)
}, 60000)
test('a room visitor sees the crowd the room counts at that hour', () => {
  const { tick, find } = lonely()
  const at = (hour, time) => {
    tick.multiplayer({ students: {}, period: 3, hour })
    return find(hour, time)
  }
  expect(at(21, 0)).toBeFalsy()
  expect(at(14, 50)?.id).toBe(1)
})
test('the same short greeting can acknowledge a shower, without claiming clear weather', () => {
  expect(greeting(0, 0, 'rain')).toContain('rain')
  expect(greeting(0, 0)).not.toBe(greeting(0, 0, 'rain'))
  expect(greeting(0, 0, 'fair')).toBe(greeting(0, 0))
})
