// The room's coarse map against the Fleming cannon as a visitor's own screen
// has it: positions come from the client's collision shapes and movement.
import { afterEach, expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { obstruction } from '../src/gameplay/navigation'
import { move } from '../src/gameplay/geo'
import { groundStride, passableStep } from '../src/gameplay/motion'
import {
  cannonDeck,
  cannonHolds,
  cannonSpine,
  flemingCannon,
  restoreCannon,
  saveCannon,
} from '../src/world/fleming/fleming'
import { packPose } from '../src/together/protocol.js'
import { cannonX, cannonZ, cannonAngle } from '../src/gameplay/roomRules.js'
import { createWorld } from '../rooms/world.js'
import { acceptMove, walkStep } from '../rooms/motion.js'
import { besideAxle, cannonHeight } from '../rooms/objects.js'
import { cannonDrop, staticBlock } from '../rooms/playfield.js'
import { walk } from './terrainFixture'

const contacts = createContacts()
const ground = Object.assign((x, z) => walk(x, z), { contacts })
flemingCannon({ contacts, box() {}, shape() {}, quad() {} }, ground)
const raised = saveCannon()
afterEach(() => restoreCannon(raised))

const clear = (x, z) => !obstruction(() => false, () => false, ground, x, z)
const c = Math.cos(cannonAngle), s = Math.sin(cannonAngle)
// `u` to the side of the gun and `v` back along it.
const gun = (u, v) => [cannonX + c * u + s * v, cannonZ - s * u + c * v]
const pose = (x, z, y = cannonDeck(x, z) ?? walk(x, z)) =>
  packPose({ room: '', mode: 0, x, z, y, yaw: 0, pitch: 0, sitting: false })

function room(down = false) {
  const world = createWorld(0)
  if (down) {
    world.objects.cannon = { phase: 'down', start: 0 }
    restoreCannon({ ...raised, state: 'down', tilt: cannonDrop })
  }
  return { world, players: [], carts: [] }
}
const accepts = (s, from, to) => {
  const a = { id: 1, pose: from, lastMove: 0, credit: 0.2 }
  const b = { id: 2, pose: from, lastMove: 0, credit: 0.2 }
  return {
    move: acceptMove(s, a, to, 300).pose !== null,
    round: walkStep(s, b, to, 300, 5.5),
  }
}
const both = { move: true, round: true }
const neither = { move: false, round: false }

// Walking as main.js does it, frame by frame at 60 fps, from one place on or
// beside the gun through each of the others. Returns what the client would send.
function clientWalk(...route) {
  const [first, ...rest] = route.map(([u, v]) => gun(u, v))
  const p = { x: first[0], z: first[1] }
  let perch = cannonDeck(p.x, p.z), frame = 0
  const sent = [pose(p.x, p.z)]
  for (const [x, z] of rest) {
    for (let far; (far = Math.hypot(x - p.x, z - p.z)) > 0.01 && frame < 600; ) {
      const step = Math.min(far, 5 / 60), from = { ...p }
      move(p, ((x - p.x) / far) * step, ((z - p.z) / far) * step, (a, b) => {
        const here = perch ?? walk(p.x, p.z), to = walk(a, b), deck = cannonDeck(a, b)
        if (deck !== undefined && deck > to - 0.08 && passableStep(here, deck)) {
          perch = deck
          return false
        }
        if (!clear(a, b)) return true
        if (perch !== undefined && cannonHolds(here, to)) return true
        if (!passableStep(perch === undefined ? here : Math.min(here, to), to)) return true
        perch = undefined
        return false
      }, true, groundStride)
      if (perch !== undefined) {
        const [a, b] = cannonSpine(from.x, from.z, p.x, p.z)
        Object.assign(p, { x: a, z: b })
        perch = cannonDeck(a, b)
      }
      if (++frame % 6 === 0) sent.push(pose(p.x, p.z))
    }
    sent.push(pose(p.x, p.z))
    // The route was really walked: nothing on the screen stopped it.
    expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.02)
  }
  return sent
}
// How many of a walk's samples each referee turns back.
function turnedBack(s, sent) {
  const moving = { id: 1, pose: sent[0], lastMove: 0, credit: 0.2 }
  const round = { id: 2, pose: sent[0], lastMove: 0, credit: 0.5 }
  const count = { move: 0, round: 0 }
  sent.slice(1).forEach((next, i) => {
    const now = (i + 1) * 100
    const taken = acceptMove(s, moving, next, now).pose
    if (taken) moving.pose = taken
    else count.move++
    if (walkStep(s, round, next, now, 5.5)) round.pose = next
    else count.round++
  })
  return count
}
const none = { move: 0, round: 0 }

test('a visitor can walk into the gap beside the axle from either end and off the trail', () => {
  for (const route of [
    [[0.52, 1.4], [0.52, 0.45], [0.52, 1.4]],
    [[0.52, -1.3], [0.52, -0.4], [0.52, -1.3]],
    [[0, 2.1], [0.55, 1.4], [0.52, 0.45], [0.52, 1.4]],
  ]) {
    const sent = clientWalk(...route)
    expect(sent.some((p) => staticBlock(p.x, p.z) && cannonDeck(p.x, p.z) === undefined)).toBe(true)
    expect(turnedBack(room(), sent)).toEqual(none)
  }
})

test('a sample may go from the barrel at the axle to any clear spot beside it', () => {
  const s = room()
  for (const [start, end] of [
    [[0.15, 0.4], [0.51, 0.5]],
    [[0.15, -0.3], [0.5, -0.38]],
  ]) {
    const to = gun(...end)
    expect(clear(...to)).toBe(true)
    expect(staticBlock(pose(...to).x, pose(...to).z)).toBe(true)
    expect(accepts(s, pose(...gun(...start)), pose(...to))).toEqual(both)
  }
  for (const down of [false, true]) {
    const state = room(down)
    let tight = 0
    const refused = []
    for (let u = -0.75; u <= 0.75; u += 0.012)
      for (let v = -0.95; v <= 0.95; v += 0.012) {
        const at = gun(u, v)
        if (!clear(...at) || cannonDeck(...at) !== undefined) continue
        const to = pose(...at)
        if (!staticBlock(to.x, to.z)) continue
        tight++
        const taken = accepts(state, pose(...gun(Math.sign(u) * 0.15, 0)), to)
        if (!taken.move || !taken.round) refused.push([+u.toFixed(3), +v.toFixed(3)])
      }
    expect(tight).toBeGreaterThan(100)
    expect(refused.length, JSON.stringify(refused.slice(0, 5))).toBe(0)
  }
})

test('the gap beside the axle opens no way into the gun or through it', () => {
  const s = room()
  const gap = pose(...gun(0.52, 0.5))
  expect(staticBlock(gap.x, gap.z)).toBe(true)
  // The wheel, the carriage below the deck, the axle and beyond the wheel.
  for (const [u, v] of [[0.75, 0.5], [0.4, 0.5], [0.52, 0.1], [1.4, 0.5]]) {
    const to = pose(...gun(u, v), gap.y)
    expect(cannonHeight(s, to, 0), `${u},${v}`).toBeUndefined()
    expect(accepts(s, gap, to), `${u},${v}`).toEqual(neither)
  }
  // What the room opens is what the screen has clear, to within a centimetre.
  const near = [-0.01, 0, 0.01]
  let opened = 0
  for (let u = -0.9; u <= 0.9; u += 0.007)
    for (let v = -1.1; v <= 1.1; v += 0.007) {
      const [x, z] = gun(u, v)
      if (!besideAxle(x, z)) continue
      opened++
      expect(near.some((a) => near.some((b) => clear(x + a, z + b))), `${u},${v}`).toBe(true)
    }
  expect(opened).toBeGreaterThan(1000)
  // On foot, out of the gap and back again is an ordinary walk.
  const open = pose(...gun(0.52, 1))
  expect(staticBlock(open.x, open.z)).toBe(false)
  expect(accepts(s, gap, open)).toEqual(both)
  expect(accepts(s, open, gap)).toEqual(both)
})

test('the foot of the fallen barrel survives rounding to centimetres', () => {
  const s = room(true)
  const rounded = []
  for (let u = -0.3; u <= 0.3; u += 0.003)
    for (let v = 1.85; v <= 1.857; v += 0.001) {
      const to = gun(u, v), packed = pose(...to)
      if (cannonDeck(...to) !== undefined && cannonHeight(s, packed, 0) === undefined &&
          staticBlock(packed.x, packed.z)) rounded.push([u, packed])
    }
  expect(rounded.length).toBeGreaterThan(0)
  const refused = rounded.filter(([u, to]) => {
    const taken = accepts(s, pose(...gun(u, 2.35)), to)
    return !taken.move || !taken.round
  })
  expect(refused.length).toBe(0)
  // The grace is a centimetre, not a way along the barrel.
  const inside = pose(...gun(0, 1.8), walk(...gun(0, 1.8)))
  expect(staticBlock(inside.x, inside.z)).toBe(true)
  expect(accepts(s, pose(...gun(0, 2)), inside)).toEqual(neither)
})
