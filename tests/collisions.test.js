import { test, expect } from 'vitest'
import { Scene } from 'three'
import { acceptMove } from '../rooms/motion.js'
import { createWorld } from '../rooms/world.js'
import { ground } from '../rooms/playfield.js'
import {
  applyFall,
  cartImpact,
  crowded,
  firmly,
  clearLanding,
  struck,
  studentFall,
  recoveryTime,
  ahead,
  separation,
  held,
  walkUp,
  elbowRoom,
  hardStop,
} from '../src/together/movement.js'
import { walkers } from '../src/gameplay/walkers'
import { createContacts } from '../src/gameplay/contacts'
import { obstruction } from '../src/gameplay/navigation'
import { canRide, ride, bikeRadius, tyreRadius, keepsRoomMargin } from '../src/gameplay/motion'

function room() {
  const a = { id: 1 }
  const b = { id: 2 }
  const s = { world: createWorld(Date.UTC(2026, 11, 20, 22)), players: [a, b], carts: [] }
  const pose = (x, z, mode = 0) => ({
    x,
    z,
    mode,
    y: ground(x, z),
    room: '',
    pitch: 0,
    yaw: Math.PI / 2,
    sitting: false,
  })
  const move = (p, position, t) => {
    const result = acceptMove(s, p, position, t)
    if (result.pose) p.pose = result.pose
    return result
  }
  return { s, a, b, pose, move, m: s.world.motion }
}

test('walking into a teammate stops against them without the room ever pulling back', () => {
  const { a, b, pose, move } = room()
  move(a, pose(-26, -28), 0)
  move(b, pose(-24, -28), 0)
  let x = -26
  // A sprint: one sample every 90 ms, held well past contact.
  for (let t = 90; t <= 1800; t += 90) {
    for (let i = 0; i < 8; i++) {
      const next = { x: x + 0.14, z: -28 }
      if (!crowded({ x, z: -28 }, next, [b.pose])) x = next.x
    }
    expect(move(a, pose(x, -28), t).pose, `at ${t} ms`).toBeTruthy()
  }
  expect(-24 - x).toBeGreaterThanOrEqual(0.6)
  expect(-24 - x).toBeLessThan(0.82)
})

// A screen draws a walking teammate a moment behind where the room has them,
// so a refusal here would snap the visitor back for something they never saw.
test('the room never pulls a walker back for meeting someone on foot', () => {
  const { a, b, pose, move } = room()
  move(a, pose(-26, -28), 0)
  move(b, pose(-25.4, -28), 0)
  expect(move(a, pose(-25.8, -28), 90).correct).toBeFalsy()
  expect(a.pose.x).toBe(-25.8)
})

test('a walking teammate reaches ahead of where they are drawn', () => {
  const drawn = { x: 0, z: 0 }
  const coming = ahead(drawn, { vx: -5, vz: 0 }, 0.25)
  // Walking to meet them from the west side of their drawn figure.
  expect(crowded({ x: -1.8, z: 0 }, { x: -1.5, z: 0 }, [drawn])).toBe(false)
  expect(crowded({ x: -1.8, z: 0 }, { x: -1.5, z: 0 }, coming)).toBe(true)
  // Following someone walking away still stops against what is on screen.
  expect(crowded({ x: -.8, z: 0 }, { x: -.6, z: 0 }, ahead(drawn, { vx: 5, vz: 0 }, 0.25))).toBe(true)
  expect(ahead(drawn, { vx: 0, vz: 0 })).toEqual([drawn])
})

// Both screens act on old positions, so two walking together can end up inside
// each other. Carrying on must not count as walking away.
test('a lagging overlap never lets one walk through the other', () => {
  const memory = {}
  // Stood clear on the east side, then the figures slid past each other.
  held({ x: 0.7, z: 0 }, { x: 0, z: 0 }, memory)
  const me = { x: -0.1, z: 0 }, them = held(me, { x: 0.1, z: 0 }, memory)
  expect(them.x).toBeLessThan(me.x)
  expect(crowded(me, { x: -0.2, z: 0 }, [them])).toBe(true)
  expect(crowded(me, { x: 0, z: 0 }, [them])).toBe(false)
  expect(separation(me, [them], 1 / 60, 1)[0]).toBeGreaterThan(0)
  // Once clear again, the side they are now on is the one that counts.
  const clear = { x: -1, z: 0 }
  expect(held(clear, { x: 0, z: 0 }, memory)).toEqual({ x: 0, z: 0 })
  expect(memory.nx).toBe(-1)
})

test('two who end up overlapping are eased apart, never thrown', () => {
  const step = 1 / 60
  const [dx, dz] = separation({ x: .1, z: 0 }, [{ x: 0, z: 0 }], step, 1)
  expect(dx).toBeGreaterThan(0)
  expect(Math.hypot(dx, dz)).toBeLessThanOrEqual(1.5 * step + 1e-9)
  expect(separation({ x: .7, z: 0 }, [{ x: 0, z: 0 }], step, 1)).toEqual([0, 0])
  // Exactly on top of each other: the two screens pick opposite ways.
  const here = [{ x: 3, z: 4 }]
  const one = separation(here[0], here, step, 1), other = separation(here[0], here, step, -1)
  expect(one[0]).toBeCloseTo(-other[0])
  expect(one[1]).toBeCloseTo(-other[1])
  expect(Math.hypot(...one)).toBeGreaterThan(0)
})

test('a visitor can always step away from or past someone they overlap', () => {
  const them = [{ x: 0, z: 0 }]
  expect(crowded({ x: 0.2, z: 0 }, { x: 0.3, z: 0 }, them)).toBe(false)
  expect(crowded({ x: 0.3, z: 0 }, { x: 0.2, z: 0 }, them)).toBe(true)
  expect(crowded({ x: -2, z: 0 }, { x: -1.9, z: 0 }, them)).toBe(false)
})

test('backing into someone topples them, and a slow forward nudge does not', () => {
  const bike = { x: 0, z: 0, yaw: 0, frameTime: 0.1 }
  expect(cartImpact(bike, -0.4, 0, 1, true)).not.toBeNull()
  expect(cartImpact(bike, 0.4, 0, -1, true)).toBeNull()
  expect(cartImpact(bike, -0.2, 0, 1, true)).toBeNull()
})

test('a rider is told when their own movement topples someone', () => {
  const from = { x: 0, z: 0, yaw: Math.PI / 2, mode: 2 }
  const them = { x: 1.9, z: 0 }
  expect(struck(from, { ...from, x: 0.9 }, 0.09, [them])).toBe(them)
  expect(struck(from, { ...from, x: 0.3 }, 0.09, [them])).toBeUndefined()
  expect(struck(from, { ...from, x: 0.9, mode: 0 }, 0.09, [them])).toBeUndefined()
})

test('a toppled teammate gets up where they landed, never sliding back', () => {
  const { a, b, pose, move, m } = room()
  move(a, pose(-26, -28, 2), 0)
  move(b, pose(-24, -28), 0)
  expect(move(a, pose(-24.8, -28, 2), 100).changed).toBe(true)
  const local = {}
  applyFall(local, 0, m, b.id, 800)
  const landed = { x: local.x, z: local.z }
  expect(Math.hypot(landed.x + 24, landed.z + 28)).toBeGreaterThan(0.4)
  for (const t of [2000, 3400, 3900]) {
    applyFall(local, 0, m, b.id, t)
    expect({ x: local.x, z: local.z }).toEqual(landed)
  }
  expect(applyFall(local, 0, m, b.id, 100 + recoveryTime)).toBe(false)
  expect({ x: local.x, z: local.z }).toEqual(landed)
  // The room holds them at the same spot, so the next step is accepted.
  expect(b.pose.x).toBeCloseTo(landed.x, 1)
  expect(b.pose.z).toBeCloseTo(landed.z, 1)
})

test('a toppled walker stands first, then walks back facing the way they go', () => {
  const hit = { x: 0, z: 0, dx: 0.6, dz: 0.8, time: 0, run: 1 }
  const lying = studentFall(hit, 1500)
  expect(lying.fall).toBe(1)
  expect(Math.hypot(lying.x, lying.z)).toBeCloseTo(1)
  // Facing the blow as they go over backwards, whatever its direction.
  expect(lying.yaw).toBeCloseTo(Math.atan2(-0.6, -0.8))
  const up = studentFall(hit, 3100)
  expect(Math.hypot(up.x, up.z)).toBeCloseTo(1)
  const back = studentFall(hit, 3600)
  expect(back.fall).toBe(0)
  expect(back.gait).toBe(1)
  expect(back.stride).toBeGreaterThan(0)
  expect(Math.hypot(back.x, back.z)).toBeLessThan(1)
  expect(back.yaw).toBeCloseTo(Math.atan2(-0.6, -0.8))
  expect(studentFall(hit, recoveryTime)).toBeUndefined()
})

test('riding a walker down reports the bump and leaves them lying in the way', () => {
  const at = () => 0
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, at, () => false)
  const player = { x: -22, z: -26, yaw: Math.PI / 2, frameTime: 0.05, pedalSpeed: 11 }
  const { friend } = tick(0, player, false, 9, player, {}, 0, 'bike')
  player.x = friend.X - 1
  expect(tick(50, player, false, 9, player, {}, 0.55, 'bike').bumped).toBe(true)
  player.pedalSpeed = 0
  tick(900, player, false, 9, player, {}, 0, 'bike')
  const { X, Z } = friend
  expect(at.peopleBlocked(X - 0.6, Z, 2, X - 0.9, Z)).toBe(true)
  expect(at.peopleBlocked(X - 0.9, Z, 2, X - 0.6, Z)).toBe(false)
  // People on foot can step over to them.
  expect(at.peopleBlocked(X - 0.4, Z, 0, X - 0.9, Z)).toBe(false)
})

function alley(width) {
  const contacts = createContacts()
  // Two long walls either side of a passage running north.
  for (const side of [-1, 1])
    contacts.box(-26 + side * (width / 2 + 0.5), -28, 1, 8, 0, -5, 20)
  const floor = Object.assign(() => 0, { contacts })
  const blocked = (x, z, wheel) =>
    obstruction(() => false, () => false, floor, x, z, undefined, !wheel, wheel)
  return { floor, blocked }
}

test('a bike fits a gap a little wider than its bars, and no narrower one', () => {
  expect(bikeRadius).toBeLessThanOrEqual(0.37)
  expect(tyreRadius).toBeLessThanOrEqual(bikeRadius + 0.01)
  const open = alley(0.85)
  expect(canRide(-26, -28, 0, open.floor, open.blocked)).toBe(true)
  const shut = alley(0.66)
  expect(canRide(-26, -28, 0, shut.floor, shut.blocked)).toBe(false)
})

test('brushing a wall steers the bike along it, a square hit still stops', () => {
  const { floor, blocked } = alley(0.9)
  const p = { x: -26, z: -26, yaw: 0.09 }
  expect(ride(p, 0, 2.4, floor, blocked)).toBe(true)
  expect(p.z).toBeLessThan(-28.2)
  expect(Math.abs(p.x + 26)).toBeLessThanOrEqual(0.45 - bikeRadius + 0.02)
  const head = { x: -26, z: -28, yaw: Math.PI / 2 }
  expect(ride(head, 0, 1, floor, blocked)).toBe(false)
  expect(head.x).toBeLessThan(-25.9)
})

test('a bike rides close beside a building instead of a metre off', () => {
  const wall = (x) => x > 1
  const floor = () => 0
  const at = (x, bike) => !!obstruction(wall, () => false, floor, x, -28, undefined, bike)
  expect(at(0.55, true)).toBe(false)
  expect(at(0.7, true)).toBe(true)
  // Walkers keep the margin they had.
  expect(at(0.55, false)).toBe(true)
})

test('a fast bike reliably topples a teammate despite the client stopping rule', () => {
  // Every alignment of 60 Hz frames against the 90 ms samples.
  for (const speed of [7.5, 11, 22]) {
    for (let phase = 0; phase < 90; phase += 6) {
      const { a, b, pose, move, m } = room()
      move(a, pose(-30, -28, 2), 0)
      move(b, pose(-24, -28), 0)
      let x = -30,
        sent = phase
      for (let t = 1000 / 60; t < 2000 && !m.falls[b.id]; t += 1000 / 60) {
        const next = x + speed / 60
        const stops = !firmly(speed, 2) && crowded({ x, z: -28 }, { x: next, z: -28 }, [b.pose], true)
        if (!stops) x = next
        if (t - sent >= 90) {
          move(a, pose(x, -28, 2), t)
          sent = t
        }
      }
      expect(m.falls[b.id], `${speed} m/s, phase ${phase}`).toBeDefined()
    }
  }
})

test('the client only rides into people when the room will agree they fall', () => {
  expect(firmly(6.4, 2)).toBe(false)
  expect(firmly(7.2, 2)).toBe(true)
  expect(firmly(-3.2, 2)).toBe(false)
  expect(firmly(-4, 2)).toBe(true)
  // An older room never topples anyone for backing up.
  expect(firmly(-5.5)).toBe(false)
  expect(firmly(7.2)).toBe(true)
})

test('nobody is knocked into a parked cart', () => {
  const { s, a, b, pose, move, m } = room()
  s.carts.push({ x: -22.6, z: -28, yaw: 0, driver: null, passenger: null })
  move(a, pose(-27, -28, 2), 0)
  move(b, pose(-24.2, -28), 0)
  expect(move(a, pose(-25, -28, 2), 100).changed).toBe(true)
  const local = {}
  applyFall(local, 0, m, b.id, 3000)
  // Half a cart and a rider's feet short of its centre line.
  expect(Math.abs(local.x + 22.6)).toBeGreaterThan(0.9)
})

test('a landing this screen finds blocked steps back toward the blow', () => {
  const wall = (x) => x > 1.05
  const clear = clearLanding({ x: 2, z: 0 }, { x: 0, z: 0 }, wall)
  expect(wall(clear.x)).toBe(false)
  expect(clear.x).toBeGreaterThan(0.6)
  expect(clearLanding({ x: 0.5, z: 0 }, { x: 0, z: 0 }, wall)).toEqual({ x: 0.5, z: 0 })
})

test('a connected rider keeps the margin the room checks against', () => {
  const wall = (x) => x > 1
  const at = (x, shared) =>
    !!obstruction(wall, () => false, () => 0, x, -28, undefined, true, false,
      undefined, undefined, undefined, shared)
  expect(at(0.55, false)).toBe(false)
  expect(at(0.55, true)).toBe(true)
})

test('a rider is not told of a topple through a wall', () => {
  const from = { x: 0, z: 0, yaw: Math.PI / 2, mode: 2 }
  const them = { x: 1.9, z: 0 }
  const wall = (x) => x > 1.3 && x < 1.6
  expect(struck(from, { ...from, x: 0.9 }, 0.09, [them], wall)).toBeUndefined()
  expect(struck(from, { ...from, x: 0.9 }, 0.09, [them], () => false)).toBe(them)
})

// A wall along x = 0. A connected rider is held .82 m off, a solo one .42 m.
test('a rider already inside the room margin can ride out of it', () => {
  const solid = (x, z, wheel, shared) => x < (shared ? 0.82 : 0.42)
  const blocked = (from, x) =>
    solid(x, 0, false, keepsRoomMargin(true, { x: from, z: 0 }, solid))
  // Closer than the room's margin after riding alone: away must work.
  expect(blocked(0.6, 0.7)).toBe(false)
  expect(blocked(0.6, 0.3)).toBe(true)
  // Otherwise the wider margin still applies.
  expect(blocked(1.5, 0.7)).toBe(true)
  expect(keepsRoomMargin(false, { x: 1.5, z: 0 }, solid)).toBe(false)
})

// Caltech Hall's lift stands beside the arrival point and throws out anyone
// who is in it, so a newcomer must not be nudged there.
test('a second visitor to Caltech Hall is not set down in the lift', () => {
  const { a, b, pose, move } = room()
  // Facing north, the first place tried beside them is due east: the lift.
  const spawn = { ...pose(0, 0), x: -4.78, z: -1.65, y: 0, yaw: 0, room: '032' }
  const first = move(a, spawn, 0).pose
  expect(first).toMatchObject({ x: -4.78, z: -1.65 })
  const second = move(b, spawn, 100).pose
  expect(Math.hypot(second.x - first.x, second.z - first.z)).toBeGreaterThanOrEqual(0.58)
  // The client leaves the floor from this strip.
  const inLift = second.x > -4.28 && second.x < -3.85 && Math.abs(second.z + 1.65) < 0.5
  expect(inLift).toBe(false)
})

// A 60 fps step at the 5 m/s walking speed, and a campus walker's pace.
const stride = 5 / 60, stroll = 1.2 / 60

const dt = 1 / 60
const toward = (me, others, step = stride) =>
  walkUp(me, { x: me.x + step, z: me.z }, others, dt)

test('walking up behind someone slows to their pace, with no stop and go', () => {
  let me = { x: 0, z: 0 }, them = { x: 2, z: 0 }
  const moved = []
  for (let i = 0; i < 150; i++) {
    const next = toward(me, [them])
    moved.push(next.x - me.x)
    me = next
    them = { x: them.x + stroll, z: 0 }
  }
  // Never stopping once under way, and ending up at their pace.
  expect(Math.min(...moved)).toBeGreaterThanOrEqual(stroll / 2)
  for (const step of moved.slice(90)) expect(step).toBeCloseTo(stroll, 4)
  expect(them.x - me.x).toBeGreaterThan(elbowRoom)
  expect(them.x - me.x).toBeLessThan(elbowRoom + 0.25)
})

test('a teammate drawn in ten-a-second pulses is followed smoothly', () => {
  // The drawn figure eases toward a new position about every 100 ms.
  let me = { x: 0, z: 0 }, target = 1, drawn = 1
  const moved = []
  for (let i = 0; i < 240; i++) {
    if (i % 6 === 0) target += stroll * 6
    drawn += (target - drawn) * Math.min(1, dt * 19)
    const next = toward(me, [{ x: drawn, z: 0 }])
    moved.push(next.x - me.x)
    me = next
  }
  const settled = moved.slice(120)
  expect(Math.min(...settled)).toBeGreaterThan(stroll * 0.7)
  expect(Math.max(...settled)).toBeLessThan(stroll * 1.3)
})

test('walking into someone off centre carries on round them', () => {
  let me = { x: 0, z: 0.2 }
  const them = { x: 2, z: 0 }
  for (let i = 0; i < 60; i++) {
    const next = toward(me, [them])
    expect(next.x).toBeGreaterThanOrEqual(me.x)
    expect(Math.hypot(next.x - them.x, next.z - them.z)).toBeGreaterThanOrEqual(elbowRoom - 1e-9)
    me = next
  }
  expect(me.x).toBeGreaterThan(them.x + 0.5)
})

test('a step near someone never carries a walker backward or deeper', () => {
  const them = [{ x: 0, z: 0 }]
  for (let around = 0; around < 6.3; around += 0.31)
    for (const gap of [0.2, 0.5, elbowRoom, 0.7])
      for (let heading = 0; heading < 6.3; heading += 0.41) {
        const from = { x: Math.cos(around) * gap, z: Math.sin(around) * gap }
        const step = { x: Math.cos(heading) * stride, z: Math.sin(heading) * stride }
        const to = walkUp(from, { x: from.x + step.x, z: from.z + step.z }, them, dt)
        expect((to.x - from.x) * step.x + (to.z - from.z) * step.z).toBeGreaterThanOrEqual(-1e-9)
        expect(Math.hypot(to.x, to.z)).toBeGreaterThanOrEqual(Math.min(gap, elbowRoom) - 1e-9)
      }
})

test('catching a campus walker up from behind goes round them without a stutter', () => {
  const at = () => 0
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, at, () => false)
  const player = { x: -22, z: -26, yaw: 0 }
  const step = (t) => tick(t, player, false, 9, player, {}, 0, 'walk')
  const { friend } = step(0)
  // Stand well aside while finding which way they are heading.
  Object.assign(player, { x: friend.X + 8, z: friend.Z + 8 })
  step(100)
  const before = { x: friend.X, z: friend.Z }
  step(600)
  const length = Math.hypot(friend.X - before.x, friend.Z - before.z)
  const hx = (friend.X - before.x) / length, hz = (friend.Z - before.z) / length
  Object.assign(player, { x: friend.X - hx * 2.5, z: friend.Z - hz * 2.5 })
  const progress = []
  let closest = 9
  for (let i = 1; i <= 90; i++) {
    const wanted = { x: player.x + hx * stride, z: player.z + hz * stride }
    const to = walkUp(player, wanted, at.peopleNear(player, wanted), dt)
    const was = { x: player.x, z: player.z }
    if (!at.peopleBlocked(to.x, to.z, 0, player.x, player.z, false, hardStop))
      Object.assign(player, to)
    progress.push((player.x - was.x) * hx + (player.z - was.z) * hz)
    step(600 + i * 1000 / 60)
    closest = Math.min(closest, Math.hypot(friend.X - player.x, friend.Z - player.z))
  }
  expect(Math.min(...progress)).toBeGreaterThan(stroll / 2)
  expect(closest).toBeGreaterThanOrEqual(hardStop)
  // Well past them by the end.
  expect((player.x - friend.X) * hx + (player.z - friend.Z) * hz).toBeGreaterThan(1)
})

test('a walker gives someone on a bike a wider berth', () => {
  let me = { x: 0, z: 0 }
  for (let i = 0; i < 240; i++) me = toward(me, [{ x: 2, z: 0, mode: 2 }])
  expect(2 - me.x).toBeCloseTo(0.74, 2)
})

test('several people at once never push a walker backward or into anyone', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let run = 0; run < 2000; run++) {
    const from = { x: 0, z: 0 }
    const others = [0, 1, 2].map(() => {
      const a = random() * 6.3, d = 0.67 + random() * 0.8
      return { x: Math.cos(a) * d, z: Math.sin(a) * d }
    })
    const a = random() * 6.3, step = { x: Math.cos(a) * stride, z: Math.sin(a) * stride }
    const to = walkUp(from, step, others, dt)
    expect(to.x * step.x + to.z * step.z).toBeGreaterThanOrEqual(-1e-12)
    for (const o of others) expect(Math.hypot(to.x - o.x, to.z - o.z)).toBeGreaterThan(hardStop)
  }
})
