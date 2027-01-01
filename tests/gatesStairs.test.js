import assert from 'node:assert/strict'
import { gatesPlan, gatesStairs } from '../src/world/gates/gatesStairs.js'
import { stepIndex } from '../src/gameplay/stairs.js'

import { test } from 'vitest'

const { landing, north, south, run, guard, capHeight, rail } = gatesPlan
const near = (a, b, tolerance = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} should be within ${tolerance} of ${b}`)

// Gridded sidewalk levels at the two feet and the middle of the landing.
function ground(x, z) {
  if (z <= 65.95) return -1.2
  if (z >= 73.45) return -1.334
  return z < 69.7 ? -1.2 - (0.06 * (z - 65.95)) / 3.75 : -1.26 - (0.074 * (z - 69.7)) / 3.75
}

function fixture() {
  const steps = stepIndex(),
    contacts = steps.solids
  const boxes = [],
    cylinders = []
  const b = {
    steps,
    contacts,
    box: (...a) => boxes.push(a),
    cyl: (...a) => cylinders.push(a),
    tread(...a) {
      steps.add(...a)
      boxes.push(a)
    },
  }
  gatesStairs(b, ground)
  const height = (x, z) => steps.height(x, z, ground(x, z))
  return { steps, contacts, boxes, cylinders, height }
}

// East-west extent of a box, including one turned to follow a flight.
function sides([x, , , w, h, d, , yaw = 0, pitch = 0]) {
  const half =
    (Math.abs(Math.cos(yaw)) * (w * Math.cos(pitch) + h * Math.abs(Math.sin(pitch))) +
      Math.abs(Math.sin(yaw)) * d) /
    2
  return [x - half, x + half]
}

const inclined = (boxes, x) => boxes.filter((a) => a[0] === x && a[8])

test('six even risers reach the Gates-Thomas landing from each foot', () => {
  const { height, steps } = fixture()
  for (const [foot, dir, low, riser] of [
    [65.95, 1, -1.2, 0.152],
    [73.45, -1, -1.334, 0.174],
  ]) {
    const levels = [low]
    for (let i = 0; i < 5; i++) levels.push(height(35.54, foot + (dir * (i + 0.5) * run) / 5))
    levels.push(height(35.54, 69.7))
    assert.equal(levels.length, 7)
    for (let i = 1; i < levels.length; i++) {
      near(levels[i] - levels[i - 1], (landing - low) / 6)
      near(levels[i] - levels[i - 1], riser, 0.001)
    }
  }
  for (const x of [34.99, 35.54, 36.4])
    for (const z of [north + 0.01, 69.7, south - 0.01]) near(height(x, z), landing)
  assert.equal(steps.landings.length, 2)
  assert.ok(steps.landings.every((f) => f.pave === false))
})

test('walkers and bikes cross the landing in both directions', () => {
  const { contacts, height, steps } = fixture()
  const route = Array.from({ length: 501 }, (_, i) => 64.7 + i * 0.02)
  for (const line of [route, [...route].reverse()])
    for (const x of [35.45, 35.52, 35.6]) {
      let feet = height(x, line[0]),
        highest = feet
      for (const z of line) {
        // Contact is tested before the feet rise onto the next tread.
        assert.equal(contacts.hits(x, z, 0.35, feet, feet + 1.8), false, `blocked at ${x}, ${z}`)
        assert.equal(steps.blocked(x, z, 0.35), false)
        const next = height(x, z)
        assert.ok(Math.abs(next - feet) < 0.18, `jump at ${x}, ${z}`)
        feet = next
        highest = Math.max(highest, feet)
      }
      near(highest, landing)
    }
})

test('the outer side is closed at the height of its visible guard and caps', () => {
  const { contacts, height } = fixture()
  for (let i = 0; i <= 148; i++) {
    const z = 66 + i * 0.05
    // Test from the raised side and from the lower sidewalk.
    for (const feet of [height(35.3, z), ground(34.6, z)])
      assert.equal(contacts.hits(guard.x, z, 0.2, feet, feet + 1.8), true, `open at ${z}`)
  }
  near(contacts.contactTop(guard.x, 69.7, 0.01, landing, 1.5), guard.top)
  assert.equal(contacts.hits(guard.x, 69.7, 0.2, guard.top, 2.4), false)
  for (const [foot, dir, low] of [
    [65.95, 1, -1.2],
    [73.45, -1, -1.334],
  ]) {
    const rise = (landing - low) / 6
    const v = run * 0.25
    const cap = low + rise + (5 * rise * v) / run + capHeight
    near(contacts.contactTop(guard.x, foot + dir * v, 0.001, cap - 0.3, cap + 1), cap, 0.05)
    assert.equal(contacts.hits(guard.x, foot + dir * v, 0.01, cap + 0.05, cap + 1.8), false)
  }
})

test('the building side has no duplicate obstacle', () => {
  const { contacts, height } = fixture()
  for (let i = 0; i <= 148; i++) {
    const z = 66 + i * 0.05,
      feet = height(36.3, z)
    assert.equal(contacts.hits(36.3, z, 0.1, feet, feet + 1.8), false)
  }
})

test('the sidewalk keeps its level and north-south clearance', () => {
  const { contacts, height, boxes } = fixture()
  for (let x = 31.8; x <= 34.501; x += 0.15)
    for (let z = 64; z <= 75.5; z += 0.1) {
      const feet = ground(x, z)
      assert.equal(height(x, z), feet)
      assert.equal(contacts.hits(x, z, 0.4, feet, feet + 1.8), false)
    }
  for (const z of [65.9, 73.5]) assert.equal(height(35.52, z), ground(35.52, z))
  for (const a of boxes) {
    const [left, right] = sides(a)
    assert.ok(left > 34.9 && right <= 36.46 + 1e-9, `outside the entrance: ${left}, ${right}`)
  }
})

test('each inclined cap runs from its foot into the landing pier', () => {
  const { boxes } = fixture()
  const caps = inclined(boxes, guard.x).filter((a) => a[4] === 0.05)
  assert.equal(caps.length, 2)
  for (const [, y, z, w, h, , , yaw, pitch] of caps) {
    const dir = z < 69.7 ? 1 : -1,
      foot = dir > 0 ? north - run : south + run,
      end = dir > 0 ? north : south,
      low = ground(35.54, foot),
      rise = (landing - low) / 6
    near(yaw, (-dir * Math.PI) / 2)
    near(Math.tan(pitch), rise / (run / 5))
    const v = dir * (z - foot)
    near(y + h / 2 / Math.cos(pitch), low + rise + (5 * rise * v) / run + capHeight)
    const half = (w / 2) * Math.cos(pitch),
      corner = (h / 2) * Math.sin(pitch)
    near(z - dir * half, foot)
    // Even the short upper corner must finish inside the masonry.
    const pier = boxes.find((a) => a[0] === guard.x && a[2] === end && !a[8])
    assert.ok(pier, 'missing landing pier')
    assert.ok(Math.abs(z + dir * (half - corner) - end) < pier[5] / 2)
    const top = y + (w / 2) * Math.sin(pitch) + (h / 2) * Math.cos(pitch)
    assert.ok(top < pier[1] + pier[4] / 2)
    near(pier[1] + pier[4] / 2, guard.top)
  }
})

test('the landing pickets and separate wall rails follow the reference', () => {
  const { boxes, cylinders } = fixture()
  assert.equal(cylinders.length, 17)
  for (const [x, y, z, , h] of cylinders) {
    assert.equal(x, guard.x)
    assert.ok(z > north && z < south)
    assert.ok(y - h / 2 > landing && y + h / 2 <= guard.top)
  }
  const rails = inclined(boxes, rail.x)
  assert.equal(rails.length, 2)
  assert.ok(rails[0][2] < north && rails[1][2] > south)
  const fittings = boxes.filter((a) => a[0] >= rail.x)
  assert.equal(fittings.length, 8)
  for (const a of fittings) {
    const [left, right] = sides(a)
    assert.ok(left >= 36.24 && right <= 36.45 + 1e-9)
  }
})

test('a low-flying visitor stops at the lintel, with the entry clear below', () => {
  const { contacts } = fixture()
  assert.equal(contacts.hits(36.26, 69.7, 0.02, 2.53, 2.65), true)
  assert.equal(contacts.hits(36.21, 69.7, 0.02, 2.76, 2.8), true)
  assert.equal(contacts.hits(36.26, 69.7, 0.02, -0.27, 2.35), false)
})
