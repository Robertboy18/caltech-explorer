import { expect, test } from 'vitest'
import { advance, newMatch, strike, contact, kickVelocity, toWorld, toPitch, ballRadius } from '../src/gameplay/soccer.js'
import { pitches } from '../src/world/athletics/pitches.js'
import { createWorld, worldCommand } from '../rooms/world.js'
import { validCommand } from '../src/together/protocol.js'
import { ground } from '../rooms/playfield.js'

const [, , angle, length, width] = pitches[0]
const ball = (over) => ({ ...newMatch()[0], ...over })
const speed = (b) => Math.hypot(b.du, b.dv)
const after = (b, seconds) => advance(b, b.t + seconds * 1000)

test('pitch coordinates round trip, and each pitch starts with a resting ball on its centre spot', () => {
  for (const [i, [x, z]] of pitches.entries()) {
    expect(toWorld(i, 0, 0)).toEqual([x, z])
    const [u, v] = toPitch(i, ...toWorld(i, 12, -7))
    expect([u, v].map((n) => +n.toFixed(6))).toEqual([12, -7])
    const b = newMatch()[i]
    expect(after(b, 3600)).toMatchObject({ u: 0, v: 0, h: ballRadius, du: 0, dv: 0 })
  }
})

test('a shot rolls, slows and stops, and plays out the same however it is stepped', () => {
  const start = strike(ball(), { vx: 8, vy: 2 })
  expect(speed(start)).toBeCloseTo(8)
  const once = after(start, 6)
  let bit = start
  for (let t = 0; t <= 6000; t += 37) bit = advance(bit, start.t + t)
  bit = advance(bit, start.t + 6000)
  expect(bit).toEqual(once)
  expect(speed(once)).toBe(0)
  expect(once.h).toBe(ballRadius)
  expect(Math.hypot(once.u, once.v)).toBeGreaterThan(8)
})

test('a ball over the line between the posts scores once, then returns to the centre', () => {
  for (const side of [1, -1]) {
    let b = ball({ u: side * (length / 2 - 3), du: side * 14 })
    b = after(b, 1)
    expect(b.score).toEqual(side > 0 ? [1, 0] : [0, 1])
    // Held in the net, not rolling out the back.
    expect(Math.abs(b.u)).toBeLessThan(length / 2 + 2)
    b = after(b, 4)
    expect(b).toMatchObject({ u: 0, v: 0, du: 0, dv: 0, score: side > 0 ? [1, 0] : [0, 1] })
  }
})

test('wide of the post or over the bar is no goal, and the ball stays by the pitch', () => {
  for (const shot of [{ v: 5 }, { h: 3.4, dh: 1 }]) {
    const b = after(ball({ u: length / 2 - 2, du: 18, ...shot }), 5)
    expect(b.score).toEqual([0, 0])
    expect(Math.abs(b.u)).toBeLessThanOrEqual(length / 2 + 2)
    expect(Math.abs(b.v)).toBeLessThanOrEqual(width / 2 + 2)
  }
  // Off the post and back into play.
  const b = after(ball({ u: length / 2 - 2, v: 3.66, du: 12 }), 0.4)
  expect(b.du).toBeLessThan(0)
  expect(b.score).toEqual([0, 0])
})

test('walking into the ball dribbles it ahead, and a still player blocks it', () => {
  const here = toWorld(0, 0, 0)
  const walking = contact(ball(), { x: here[0] - 0.4, z: here[1] }, { x: 5, z: 0 })
  expect(walking.vx).toBeGreaterThan(5)
  const [x, z] = here
  expect(contact(ball(), { x: x - 1, z }, { x: 5, z: 0 })).toBeUndefined()
  // Already running away from the player: no second touch.
  expect(contact(strike(ball(), { vx: 9 }), { x: x - 0.4, z }, { x: 5, z: 0 })).toBeUndefined()
})

test('a kick goes where the player faces, and looking up lifts it', () => {
  const flat = kickVelocity(0, 0, false), lofted = kickVelocity(0, 0.5, false), hard = kickVelocity(Math.PI / 2, 0, true)
  expect(flat.vz).toBeLessThan(-12)
  expect(flat.vx).toBeCloseTo(0)
  expect(lofted.vy).toBeGreaterThan(flat.vy)
  expect(hard.vx).toBeGreaterThan(-flat.vz)
})

function room() {
  const s = { world: createWorld(Date.UTC(2026, 11, 20, 22)), players: [], carts: [] }
  const [x, z] = toWorld(0, -0.8, 0)
  const p = { id: 1, pose: { x, z, y: ground(x, z), mode: 0, room: '', yaw: 0, pitch: 0 } }
  s.players.push(p)
  return { s, p, kick: (msg, now = 1000) => worldCommand(s, p, { type: 'ball', pitch: 0, vx: 10, vz: 0, vy: 2, ...msg }, now, now) }
}

test('the room moves its ball only for someone beside it', () => {
  const { s, p, kick } = room()
  expect(kick()).toBe(true)
  const sent = s.world.soccer[0]
  expect(sent.t).toBeGreaterThan(0)
  expect(speed(sent)).toBeCloseTo(10)
  // It has rolled away now, so the same player cannot reach it.
  expect(kick({}, 4000)).toBeFalsy()
  expect(s.world.soccer[0]).toBe(sent)
  for (const pose of [{ ...p.pose, mode: 1 }, { ...p.pose, room: '053' }, null]) {
    const other = room()
    other.p.pose = pose
    expect(other.kick()).toBeFalsy()
  }
})

test('a room saved before there were balls gets them on the first touch', () => {
  const { s, kick } = room()
  delete s.world.soccer
  expect(kick()).toBe(true)
  expect(s.world.soccer).toHaveLength(pitches.length)
})

test('only well-formed ball commands reach the room', () => {
  const good = { type: 'ball', pitch: 1, vx: 3, vz: -4, vy: 0, command: 1 }
  expect(validCommand(good)).toBe(true)
  for (const bad of [{ pitch: 2 }, { vx: NaN }, { vz: 1e9 }, { vy: -20 }, { vx: '3' }])
    expect(validCommand({ ...good, ...bad })).toBe(false)
})
