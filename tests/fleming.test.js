import { Ray, Vector3 } from 'three'
import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { obstruction } from '../src/gameplay/navigation'
import { flightElevation } from '../src/gameplay/motion'
import {
  cannonAboard,
  cannonAside,
  cannonCarries,
  cannonDeck,
  cannonDown,
  cannonHolds,
  cannonLift,
  cannonMetal,
  cannonPose,
  cannonSite,
  cannonSpine,
  cannonStation,
  cannonTick,
  flemingCannon,
} from '../src/world/fleming/fleming'
import { fallTime, liftTime, muzzle, raisedAfter } from '../src/gameplay/cannonTip'
import { walk } from './terrainFixture'
import { depot, relay } from '../src/rules/relay'

function site() {
  const contacts = createContacts()
  const ground = Object.assign((x, z) => walk(x, z), { contacts })
  const vertices = []
  flemingCannon(
    {
      contacts,
      box() {},
      shape() {},
      quad(a, b, c, d) {
        vertices.push(a, b, c, d)
      },
    },
    ground,
  )
  const blocked = (x, z, bike, y) =>
    !!obstruction(
      () => false,
      () => false,
      ground,
      x,
      z,
      y,
      bike,
    )
  return { vertices, blocked, ground }
}

test('the two wheels rest on the sloping apron and match the high return', () => {
  const { vertices } = site()
  expect(vertices.flat().every(Number.isFinite)).toBe(true)
  for (const [x, z] of [
    [196.855, 97.655],
    [198.561, 97.965],
  ]) {
    const heights = vertices.filter(([u, , v]) => Math.hypot(u - x, v - z) < 0.075).map((p) => p[1])
    expect(Math.abs(Math.min(...heights) - walk(x, z))).toBeLessThan(0.021)
    expect(Math.max(...heights) - walk(x, z)).toBeCloseTo(1.408, 1)
  }
  // Only one point samples the upper end. Compare to its upper surface.
  const ray = new Ray(new Vector3(197.96, 6, 96.37), new Vector3(0, -1, 0))
  let highest = -Infinity
  for (let i = 0; i < vertices.length; i += 4) {
    const [a, b, c, d] = vertices.slice(i, i + 4).map((p) => new Vector3(...p))
    const hit =
      ray.intersectTriangle(a, b, c, false, new Vector3()) ||
      ray.intersectTriangle(a, c, d, false, new Vector3())
    if (hit) highest = Math.max(highest, hit.y)
  }
  expect(Math.abs(highest - 1.34)).toBeLessThan(0.177)
})
test('descending from just above the raised end keeps the camera clear', () => {
  const { blocked } = site()
  const x = 198.025,
    z = 96.07
  const probe = (y) => blocked(x, z, false, y)
  const start = walk(x, z) + 3.48
  expect(probe(start)).toBe(false)
  expect(probe(start - 0.48)).toBe(true)
  const eye = flightElevation(start, -0.48, probe)
  expect(probe(eye)).toBe(false)
  expect(eye).toBeLessThan(start)
})
test('the carriage blocks walking and riding but leaves the main walk and Fleming door accessible', () => {
  const { blocked } = site()
  for (const bike of [false, true]) {
    for (const [x, z] of [
      [196.85, 97.68],
      [198.56, 97.94],
      [197.7, 97.86],
      [197.24, 100.44],
    ])
      expect(blocked(x, z, bike), String([x, z])).toBe(true)
    for (let x = 177; x < 209; x += 0.1) expect(blocked(x, 94, bike), String(x)).toBe(false)
    for (let z = 94; z < 104; z += 0.1) expect(blocked(199.401, z, bike), String(z)).toBe(false)
  }
  expect(blocked(197.96, 96.37, false, 1.28)).toBe(true)
  expect(blocked(197.96, 96.37, false, -0.4)).toBe(false)
  expect(blocked(197.71, 97.82, false, 2.4)).toBe(false)
  expect(relay({ carrying: true, elapsed: 1, until: 10 }, ...depot).result).toMatch(
    /Back at Fleming/,
  )
})

const c = Math.cos(-0.18),
  s = Math.sin(-0.18)
const at = (v, u = 0) => [cannonSite[0] + c * u + s * v, cannonSite[1] - s * u + c * v]
const height = (point) => cannonDeck(...point) - walk(...point)
const wait = (seconds, rider = null) => {
  let moving = 0,
    rests = 0
  for (let t = 0; t < seconds; t += 0.05) {
    const state = cannonTick(0.05, rider)
    if (state === 1) moving++
    if (state === 2) rests++
  }
  return { moving, rests }
}

test('a visitor at the muzzle tips the barrel to the bricks, where it stays', () => {
  const { blocked } = site()
  const top = at(muzzle + 0.3),
    rider = { x: top[0], z: top[1] },
    trailEnd = at(3)
  expect(height(top)).toBeGreaterThan(2.7)
  expect(cannonDeck(...at(0, 0.5))).toBeUndefined()
  expect(cannonDown()).toBeUndefined()
  // Nothing moves for a visitor on the trail or on the paving.
  expect(cannonTick(0.1, { x: trailEnd[0], z: trailEnd[1] })).toBe(0)
  expect(cannonTick(0.1, null)).toBe(0)
  expect(cannonHolds(walk(...top) + 3, walk(...top))).toBe(true)
  expect(cannonHolds(walk(...top) + 1, walk(...top))).toBe(false)
  expect(cannonTick(0.1, rider)).toBe(0)
  expect(cannonHolds(0, 0)).toBe(true)
  const { moving, rests } = wait(fallTime + 0.2, rider)
  expect(moving).toBeGreaterThan(40)
  expect(rests).toBe(1)
  // The rider is set down on the low end of the barrel and can step off.
  expect(height(top)).toBeGreaterThan(0.15)
  expect(height(top)).toBeLessThan(0.75)
  expect(cannonHolds(0, 0)).toBe(false)
  // The carriage and trail have not moved. The barrel now bars the apron.
  expect(blocked(...trailEnd, false)).toBe(true)
  expect(blocked(...at(1.2), false)).toBe(true)
  expect(blocked(...at(-1.3), false)).toBe(true)
  expect(blocked(...at(-1.3, 0.46), false)).toBe(false)
  expect(blocked(...at(-2.3), false)).toBe(false)
  // It does not right itself, however long it is left.
  expect(wait(200)).toEqual({ moving: 0, rests: 0 })
  expect(cannonDown()).toBeGreaterThan(199)
  expect(height(top)).toBeLessThan(0.75)
  expect(cannonPose()).toBeNull()
})

test('lifting raises the fallen barrel back to its rest and re-arms the tip', () => {
  site()
  const top = at(muzzle + 0.3),
    rider = { x: top[0], z: top[1] }
  // Only a fallen barrel can be lifted.
  expect(cannonLift(1.7)).toBe(false)
  cannonTick(0.1, rider)
  wait(fallTime + 0.2, rider)
  // Lifters stand either side of the barrel, facing it, clear of each other.
  const west = cannonStation(...at(-1, -3)),
    east = cannonStation(...at(-1, 3))
  expect(west.side).toBe(-1)
  expect(east.side).toBe(1)
  expect(Math.hypot(west.x - east.x, west.z - east.z)).toBeCloseTo(0.92)
  expect(west.face[0] * (east.x - west.x) + west.face[1] * (east.z - west.z)).toBeCloseTo(0.92)
  expect(cannonStation(...at(-1, 3), { x: east.x, z: east.z }).side).toBe(-1)
  expect(cannonLift(1.7)).toBe(true)
  expect(cannonLift(1.7)).toBe(false)
  expect(cannonDown()).toBeUndefined()
  expect(cannonPose()).toMatchObject({ crouch: 0, hold: 0 })
  wait(1.5)
  expect(cannonPose().crouch).toBeGreaterThan(0.9)
  expect(height(top)).toBeLessThan(0.75)
  expect(cannonHolds(0, 0)).toBe(true)
  const { rests } = wait(raisedAfter - 1.5 + 0.1, rider)
  expect(rests).toBe(1)
  expect(height(top)).toBeGreaterThan(2.7)
  // The lifter is still dusting their hands after the barrel has settled.
  expect(cannonPose().brush).toBe(true)
  wait(liftTime - raisedAfter, rider)
  expect(cannonPose()).toBeNull()
  // A rider who stayed at the muzzle must step back before it tips again.
  expect(wait(1, rider)).toEqual({ moving: 0, rests: 0 })
  cannonTick(0.05, null)
  cannonTick(0.05, rider)
  expect(wait(1, rider).moving).toBeGreaterThan(10)
  // A visitor under the falling barrel is set down beside the carriage.
  const aside = cannonAside(...at(-1.2, 0.1))
  expect(aside).toHaveLength(4)
  expect(Math.hypot(aside[0][0] - at(-1.2)[0], aside[0][1] - at(-1.2)[1])).toBeCloseTo(0.5)
  expect(Math.hypot(aside[1][0] - aside[0][0], aside[1][1] - aside[0][1])).toBeCloseTo(1)
  // Someone blocked elsewhere on the apron is left where they are.
  expect(cannonAside(...at(-1.2, 1.4))).toEqual([])
  expect(cannonAside(...at(6))).toEqual([])
})

test('the turning barrel carries its rider down to the bricks and back up', () => {
  site()
  const start = at(muzzle + 0.55),
    rider = { x: start[0], z: start[1] }
  expect(cannonCarries()).toBe(false)
  cannonTick(1 / 60, rider)
  let lowest = Infinity,
    furthest = 0,
    carries = 0
  for (let t = 0; t < fallTime + 0.2; t += 1 / 60) {
    const before = [rider.x, rider.z]
    cannonTick(1 / 60, rider)
    if (cannonCarries()) carries++
    // Never dropped, and never thrown more than a small step in one frame.
    const deck = cannonDeck(rider.x, rider.z)
    expect(deck, String(t)).toBeDefined()
    lowest = Math.min(lowest, deck - walk(rider.x, rider.z))
    furthest = Math.max(furthest, Math.hypot(rider.x - before[0], rider.z - before[1]))
  }
  expect(carries).toBeGreaterThan(150)
  expect(furthest).toBeLessThan(0.06)
  expect(cannonCarries()).toBe(false)
  expect(cannonDown()).toBeGreaterThan(0)
  // Set down on the sloping barrel, low enough to hop to the bricks.
  const rest = cannonDeck(rider.x, rider.z) - walk(rider.x, rider.z)
  expect(rest).toBeLessThan(0.95)
  expect(rest).toBeGreaterThan(0.2)
  expect(lowest).toBeGreaterThan(0.2)
  expect(cannonHolds(rest, 0)).toBe(false)
  // Someone who stays on while it is lifted is raised to where they began.
  expect(cannonLift(1.7)).toBe(true)
  for (let t = 0; t < raisedAfter + 0.1; t += 1 / 60) {
    cannonTick(1 / 60, rider)
    expect(cannonDeck(rider.x, rider.z), String(t)).toBeDefined()
  }
  expect(Math.hypot(rider.x - start[0], rider.z - start[1])).toBeLessThan(0.02)
  expect(cannonCarries()).toBe(false)
})

test('the chase view passes through the open gun that stops a walker', () => {
  const { blocked, ground } = site()
  const sees = (x, z, y) =>
    !obstruction(() => false, () => false, ground, x, z, y, false, false, undefined, undefined, cannonMetal)
  // Under the raised barrel, at the wheel hub and inside the carriage.
  for (const [v, u, h] of [
    [-1, 0, 2.5],
    [0, 0.75, 0.7],
    [0.2, 0, 1.2],
    [2.9, 0, 0.1],
  ]) {
    const [x, z] = at(v, u),
      y = walk(x, z) + h
    expect(blocked(x, z, false, y), `${v} ${u}`).toBe(true)
    expect(sees(x, z, y), `${v} ${u}`).toBe(true)
  }
  // Anything else still closes the view.
  const post = at(-4),
    base = walk(...post)
  ground.contacts.box(...post, 1, 1, 0, base, base + 9)
  expect(sees(...post, base + 1)).toBe(false)
})

test('an off-centre approach from behind still climbs, drawn to the middle of the trail', () => {
  const { blocked } = site()
  const offset = ([px, pz]) => c * (px - cannonSite[0]) - s * (pz - cannonSite[1])
  // The mouth takes a visitor well to either side of the trail end.
  for (const u of [-0.7, -0.45, 0.45, 0.7]) expect(cannonDeck(...at(3.4, u)), String(u)).toBeDefined()
  expect(cannonDeck(...at(3.4, 0.8))).toBeUndefined()
  // No strip beside the trail both stops a walker and refuses to carry them.
  for (let v = 1.9; v <= 3; v += 0.1)
    for (const u of [-0.46, -0.4, 0.4, 0.46])
      expect(blocked(...at(v, u), false) && cannonDeck(...at(v, u)) === undefined, `${v} ${u}`).toBe(false)
  // Only someone up on the metal counts as aboard. The bricks at the foot
  // of the trail do not keep a lifter waiting.
  expect(cannonAboard(...at(3.4, 0.6))).toBe(false)
  expect(cannonAboard(...at(3.3, 0))).toBe(false)
  expect(cannonAboard(...at(2.6, 0.2))).toBe(true)
  expect(cannonAboard(...at(-1, 0))).toBe(true)
  expect(cannonAboard(...at(-1, 1))).toBe(false)
  // The ramp to the breech is as wide as the trail. The barrel keeps its
  // narrow top.
  expect(cannonDeck(...at(1.6, 0.4))).toBeDefined()
  expect(cannonDeck(...at(1, 0.4))).toBeUndefined()
  expect(cannonDeck(...at(-1, 0.4))).toBeUndefined()
  // Walking straight ahead from well off to one side closes on the centre
  // line fast enough to stay on the spine all the way to the breech.
  let here = at(3.44, 0.6)
  for (let v = 3.44 - 0.083; v > 1.3; v -= 0.083) {
    const ahead = at(v, offset(here))
    expect(cannonDeck(...ahead), String(v)).toBeDefined()
    here = cannonSpine(...here, ...ahead)
    expect(cannonDeck(...here), String(v)).toBeDefined()
  }
  expect(Math.abs(offset(here))).toBeLessThan(0.1)
  // Standing still, stepping sideways or walking the bricks moves nobody.
  const still = at(2.5, 0.3)
  expect(cannonSpine(...still, ...still)).toEqual(still)
  const sideways = cannonSpine(...at(2.5, 0.2), ...still)
  expect(Math.hypot(sideways[0] - still[0], sideways[1] - still[1])).toBeLessThan(1e-9)
  expect(cannonSpine(...at(5, 0.3), ...at(4.9, 0.3))).toEqual(at(4.9, 0.3))
})
