import { Scene } from 'three'
import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { cannonCrew, patience } from '../src/gameplay/cannonCrew'
import { cannonDown, cannonSite, cannonStation, cannonTick, flemingCannon } from '../src/world/fleming/fleming'
import { fallTime, liftTime, muzzle } from '../src/gameplay/cannonTip'
import { walkers } from '../src/gameplay/walkers'

const c = Math.cos(-0.18),
  s = Math.sin(-0.18)
const at = (v, u = 0) => [cannonSite[0] + c * u + s * v, cannonSite[1] - s * u + c * v]
const open = () => false

function tipped() {
  const contacts = createContacts()
  flemingCannon({ contacts, box() {}, shape() {}, quad() {} }, Object.assign(() => 0, { contacts }))
  const [x, z] = at(muzzle + 0.3)
  cannonTick(0.05, { x, z })
  for (let t = 0; t < fallTime + 0.1; t += 0.05) cannonTick(0.05, { x, z })
  expect(cannonDown()).toBeLessThan(0.2)
}

test('the visitor beside the fallen barrel can squat, lift it and get their view back', () => {
  tipped()
  const crew = cannonCrew(() => undefined)
  const [x, z] = at(-1.6, 1.4),
    p = { x, z, yaw: 0.4, pitch: 0.2, orbit: 0 }
  expect(crew.offer({ ...p, x: x + 9 }, open)).toBe(false)
  expect(crew.offer({ ...p, onCannon: true }, open)).toBe(false)
  expect(crew.offer(p, () => true)).toBe(false)
  // With the near side taken, a visitor in front of the muzzle is sent to
  // the other. One who would have to cross the barrel is not.
  const near = cannonStation(x, z)
  const taken = (a, b) => Math.hypot(a - near.x, b - near.z) < 0.3
  const [fx, fz] = at(-2.6, 0.2)
  expect(cannonStation(fx, fz).side).toBe(near.side)
  expect(crew.offer({ ...p, x: fx, z: fz }, taken)).toBe(true)
  expect(crew.offer(p, taken)).toBe(false)
  // Anything in the way of the few steps to the barrel withdraws the offer.
  const wall = (a, b) => Math.abs(a - (x + near.x) / 2) < 0.1 && Math.abs(b - (z + near.z) / 2) < 0.6
  expect(crew.offer(p, wall)).toBe(false)
  expect(crew.offer(p, open)).toBe(true)
  crew.start(p, open)
  expect(crew.busy).toBe(true)
  expect(crew.offer(p, open)).toBe(false)
  const spot = cannonStation(x, z)
  let squat = 0,
    highest = 0,
    swung = 0
  for (let t = 0; t < liftTime + 0.2; t += 0.05) {
    cannonTick(0.05, null)
    const active = crew.update(0.05, p, true)
    if (!active) break
    squat = Math.max(squat, p.lift.crouch)
    highest = Math.max(highest, p.lift.hold * p.lift.hands)
    swung = Math.max(swung, Math.abs(p.orbit))
    if (t > 0.6) {
      // In place beside the barrel, facing across it.
      expect(Math.hypot(p.x - spot.x, p.z - spot.z)).toBeLessThan(1e-9)
      expect(Math.sin(p.yaw)).toBeCloseTo(spot.face[0])
      expect(-Math.cos(p.yaw)).toBeCloseTo(spot.face[1])
    }
  }
  expect(squat).toBeGreaterThan(0.95)
  expect(highest).toBeGreaterThan(1.6)
  expect(swung).toBeGreaterThan(0.8)
  expect(crew.busy).toBe(false)
  expect(p.lift).toBeUndefined()
  expect(p.orbit).toBe(0)
  expect(cannonDown()).toBeUndefined()
  expect(crew.offer(p, open)).toBe(false)
})

test('leaving on a bike or by a map link mid-lift frees the visitor and the barrel still rises', () => {
  for (const leave of ['bike', 'link']) {
    tipped()
    const crew = cannonCrew(() => undefined)
    const [x, z] = at(-1.2, 1),
      p = { x, z, yaw: 0, pitch: 0, orbit: 0 }
    crew.start(p, open)
    for (let t = 0; t < 2; t += 0.05) {
      cannonTick(0.05, null)
      crew.update(0.05, p, true)
    }
    expect(p.lift.crouch).toBeGreaterThan(0)
    // A link elsewhere must not drag them back to the barrel.
    if (leave === 'link') p.x += 40
    expect(crew.update(0.05, p, leave === 'link')).toBe(false)
    expect(p.lift).toBeUndefined()
    expect(p.orbit).toBe(0)
    expect(crew.busy).toBe(false)
    if (leave === 'link') expect(p.x).toBeCloseTo(cannonStation(x, z).x + 40)
    for (let t = 0; t < liftTime; t += 0.05) cannonTick(0.05, null)
    expect(cannonDown()).toBeUndefined()
  }
})

test('after a minute a passing student leaves the path, lifts the barrel and walks back', () => {
  tipped()
  const ground = Object.assign(() => 0, { contacts: createContacts() })
  // Olive Walk passes five metres north of the cannon.
  const data = { buildings: [], paths: [[[[230, 92.7], [170, 92.7]], 3, 'footway']] }
  const tick = walkers(new Scene(), data, ground, () => false)
  let helper
  const crew = cannonCrew((station) => (helper = tick.summon(station)))
  const p = { x: 150, z: 60, yaw: 0, pitch: 0, orbit: 0 },
    eye = { x: 197, z: 100 }
  let time = 0
  const step = (seconds) => {
    let last
    for (let t = 0; t < seconds; t += 0.05) {
      time += 50
      cannonTick(0.05, null)
      last = crew.update(0.05, p, true)
      tick(time, eye, false, 9, p, {}, 0, 'walk')
    }
    return last
  }
  expect(step(patience - 1)).toBe(false)
  expect(helper).toBeUndefined()
  expect(step(2)).toBe(true)
  // The student on the nearest path comes, by way of the point abreast of the barrel.
  expect(helper.stage).toBe('path')
  expect(helper.D.z).toBeCloseTo(92.7)
  expect(Math.abs(helper.D.x - helper.S.x)).toBeLessThan(0.01)
  const student = helper,
    stages = new Set(),
    start = time
  let crouched = 0,
    raised = 0,
    offPath = 0,
    previous = [student.x, student.z]
  while (crew.active && time - start < 90000) {
    step(0.05)
    stages.add(student.stage)
    // Never faster than a jog, and never through the barrel.
    expect(Math.hypot(student.x - previous[0], student.z - previous[1])).toBeLessThan(0.13)
    previous = [student.x, student.z]
    offPath = Math.max(offPath, Math.abs(student.z - 92.7))
    if (student.pose) {
      crouched = Math.max(crouched, student.pose.crouch)
      raised = Math.max(raised, student.pose.hold * student.pose.hands)
      expect(Math.hypot(student.x - student.S.x, student.z - student.S.z)).toBeLessThan(0.03)
    }
  }
  expect([...stages]).toEqual(['path', 'cross', 'ready', 'back'])
  expect(crouched).toBeGreaterThan(0.95)
  expect(raised).toBeGreaterThan(1.5)
  expect(offPath).toBeGreaterThan(3)
  expect(cannonDown()).toBeUndefined()
  // They walk back to the path and carry on from where they left it.
  expect(tick.summon(() => student.S)).toBeUndefined()
  step(8)
  expect(student.p.pose).toBeUndefined()
  expect(Math.abs(student.p.Z - 92.7)).toBeLessThan(0.01)
  expect(Math.abs(student.p.X - student.D.x)).toBeLessThan(12)
  expect(tick.summon(() => student.S)).toBeDefined()
})

test('a student in place waits for a visitor on the barrel, and one knocked down gives up', () => {
  tipped()
  const ground = Object.assign(() => 0, { contacts: createContacts() })
  const data = { buildings: [], paths: [[[[230, 92.7], [170, 92.7]], 3, 'footway']] }
  const tick = walkers(new Scene(), data, ground, () => false)
  let helper
  const crew = cannonCrew((station) => (helper = tick.summon(station)))
  const p = { x: 150, z: 60, yaw: 0, pitch: 0, orbit: 0, onCannon: true }
  let time = 0
  const step = (seconds) => {
    for (let t = 0; t < seconds; t += 0.05) {
      time += 50
      cannonTick(0.05, null)
      crew.update(0.05, p, true)
      tick(time, p, false, 9, p, {}, 0, 'walk')
    }
  }
  step(patience + 1)
  const student = helper
  while (!student.ready && time < 200000) step(0.5)
  expect(student.ready).toBe(true)
  // Nothing rises while the visitor is still on the barrel.
  step(5)
  expect(cannonDown()).toBeGreaterThan(patience)
  expect(student.pose).toBeNull()
  p.onCannon = false
  step(2)
  expect(cannonDown()).toBeUndefined()
  expect(student.pose.crouch).toBeGreaterThan(0.5)
  // A cart knocks the student over mid-lift. They drop the pose, the barrel
  // finishes rising on its own and they walk back once they are up.
  student.p.fall = { x: student.x, z: student.z, dx: 1, dz: 0, time, run: 0 }
  step(0.1)
  expect(student.stage).toBe('back')
  expect(student.p.pose).toBeUndefined()
  expect(crew.active).toBe(false)
  step(liftTime)
  expect(cannonDown()).toBeUndefined()
  step(12)
  expect(student.p.fall).toBeUndefined()
  expect(Math.abs(student.p.Z - 92.7)).toBeLessThan(0.01)
  expect(tick.summon(() => student.S)).toBeDefined()
})

test('a student on the way turns back when the visitor lifts the barrel first', () => {
  tipped()
  const ground = Object.assign(() => 0, { contacts: createContacts() })
  const data = { buildings: [], paths: [[[[230, 92.7], [170, 92.7]], 3, 'footway']] }
  const tick = walkers(new Scene(), data, ground, () => false)
  let helper
  const crew = cannonCrew((station) => (helper = tick.summon(station)))
  const [x, z] = at(-1.2, -1.5),
    p = { x, z, yaw: 0, pitch: 0, orbit: 0 }
  let time = 0
  const step = (seconds) => {
    for (let t = 0; t < seconds; t += 0.05) {
      time += 50
      cannonTick(0.05, null)
      crew.update(0.05, p, true)
      tick(time, p, false, 9, p, {}, 0, 'walk')
    }
  }
  step(patience + 1)
  expect(helper.stage).toBe('path')
  // The visitor is offered the lift until the student is in position.
  expect(crew.offer(p, open)).toBe(true)
  crew.start(p, open)
  step(0.1)
  expect(helper.stage).toBe('back')
  step(liftTime)
  expect(crew.active).toBe(false)
  expect(cannonDown()).toBeUndefined()
  expect(helper.p.pose).toBeUndefined()
})
