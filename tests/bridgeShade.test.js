import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createContacts } from '../src/gameplay/contacts'
import { patioChair } from '../src/world/catalina/catalinaPatio'
import { benchInReach } from '../src/gameplay/benchReach'
import { bridgeShade } from '../src/world/bridge/bridgeShade.js'

const X = -120.35,
  Z = 151.98,
  grade = -0.35
const level = () => grade
const slopes = [
  level,
  (x) => grade + 0.06 * (x - X),
  (x) => grade - 0.06 * (x - X),
  (x, z) => grade + 0.06 * (z - Z),
  (x, z) => grade - 0.06 * (z - Z),
]
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)

function draw(ground = level) {
  const boxes = [],
    cyls = [],
    quads = [],
    chairs = [],
    benches = [],
    seats = [],
    contacts = createContacts()
  bridgeShade(
    {
      contacts,
      box: (x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) =>
        boxes.push({ x, y, z, w, h, d, c, ry, rz, rx }),
      cyl: (x, y, z, r, h, c) => cyls.push({ x, y, z, r, h, c }),
      quad: (...args) => quads.push(args),
      // The same contact as the seat callback in build.js.
      bench: (x, z, y, w, d, yaw, chair = false) => {
        const seat = { x, z, y, w, d, yaw }
        seats.push(seat)
        if (chair) chairs.push(seat)
        else benches.push(seat)
        contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05, seat)
      },
    },
    ground,
  )
  return { boxes, cyls, quads, seats, contacts, chairs, benches }
}

// World corners of a box with the YXZ rotation used by Batch.shape.
function corners(o) {
  const out = []
  for (const i of [-0.5, 0.5])
    for (const j of [-0.5, 0.5])
      for (const k of [-0.5, 0.5]) {
        const u = i * o.w,
          y = j * o.h * Math.cos(o.rx) - k * o.d * Math.sin(o.rx),
          v = j * o.h * Math.sin(o.rx) + k * o.d * Math.cos(o.rx)
        out.push([
          o.x + u * Math.cos(o.ry) + v * Math.sin(o.ry),
          o.y + y,
          o.z - u * Math.sin(o.ry) + v * Math.cos(o.ry),
        ])
      }
  return out
}

// A point in a seat's own frame, with v toward the way it faces.
const beside = ({ x, z, yaw }, u, v) => ({
  x: x + u * Math.cos(yaw) + v * Math.sin(yaw),
  z: z - u * Math.sin(yaw) + v * Math.cos(yaw),
})

const atTable = (o) => Math.hypot(o.x - X, o.z - Z) < 1.3 && o.y < 1.2

test('registers four chairs and two west-facing benches', () => {
  const { seats, chairs } = draw()
  assert.equal(seats.length, 6)
  for (const seat of chairs) near(seat.y, grade + 0.455, 0.02)
  const [timber, stone] = seats.slice(4)
  near(timber.x, -123.24)
  near(timber.z, 146.4)
  near(timber.y, grade + 0.47)
  near(timber.d, 0.59)
  near(stone.x, -118.15)
  near(stone.z, 152.1)
  near(stone.y, grade + 0.46)
  near(stone.w, 2.96)
  near(stone.d, 0.52)
  for (const seat of [timber, stone]) near(seat.yaw, -Math.PI / 2)
})

test('faces a chair to the table from each cardinal side', () => {
  const { chairs, boxes } = draw()
  const sides = new Set()
  for (const seat of chairs) {
    const u = seat.x - X,
      v = seat.z - Z,
      r = Math.hypot(u, v)
    near(Math.min(Math.abs(u), Math.abs(v)), 0)
    near(Math.sin(seat.yaw), -u / r)
    near(Math.cos(seat.yaw), -v / r)
    sides.add(`${Math.round(u / r) + 0},${Math.round(v / r) + 0}`)
    // The high back stands behind the sitter.
    const back = boxes.filter(
      (o) => atTable(o) && Math.hypot(o.x - seat.x, o.z - seat.z) < 0.35 && o.y > seat.y + 0.1,
    )
    assert.ok(back.length >= 6)
    for (const o of back)
      assert.ok((o.x - seat.x) * Math.sin(seat.yaw) + (o.z - seat.z) * Math.cos(seat.yaw) < -0.2)
    const top = Math.max(...back.flatMap(corners).map((p) => p[1]))
    assert.ok(top > grade + 1)
  }
  assert.equal(sides.size, 4)
})

test('keeps the table and chairs inside a 2.18 m square', () => {
  const { boxes } = draw()
  const set = boxes.filter(atTable)
  assert.ok(set.length > 50)
  for (const [x, , z] of set.flatMap(corners)) {
    assert.ok(Math.abs(x - X) <= 1.09 + 1e-6)
    assert.ok(Math.abs(z - Z) <= 1.09 + 1e-6)
  }
})

test('has a round top made of separate slats, clear of the chairs', () => {
  const { boxes, chairs } = draw()
  const slats = boxes
    .filter((o) => atTable(o) && Math.abs(o.y + o.h / 2 - grade - 0.745) < 1e-6)
    .sort((a, c) => a.x - c.x)
  assert.ok(slats.length >= 7)
  assert.ok(slats[0].d < slats[Math.floor(slats.length / 2)].d)
  for (const [i, o] of slats.entries())
    if (i) assert.ok(o.x - o.w / 2 > slats[i - 1].x + slats[i - 1].w / 2)
  const rim = Math.max(...slats.flatMap(corners).map(([x, , z]) => Math.hypot(x - X, z - Z)))
  for (const seat of chairs) assert.ok(Math.hypot(seat.x - X, seat.z - Z) - seat.d / 2 > rim)
})

test('raises an octagonal canopy to the surveyed heights at any grade', () => {
  for (const ground of [level, () => 0.05]) {
    const { quads, boxes, cyls } = draw(ground)
    assert.equal(quads.length, 8)
    for (const [a, b, c] of quads) {
      for (const p of [a, b]) {
        near(p[1], 1.92)
        near(Math.hypot(p[0] - X, p[2] - Z), 1.39)
      }
      assert.deepEqual(c, [X, 2.49, Z])
      // The winding faces up, so the sun lights the top of the cloth.
      const u = b.map((n, i) => n - a[i]),
        v = c.map((n, i) => n - a[i])
      assert.ok(u[2] * v[0] - u[0] * v[2] > 0)
    }
    const ribs = boxes.filter((o) => o.y > 1.8)
    assert.equal(ribs.length, 8)
    for (const p of ribs.flatMap(corners)) {
      assert.ok(p[1] > 1.88 && p[1] < 2.5)
      assert.ok(Math.hypot(p[0] - X, p[2] - Z) < 1.4)
    }
    const pole = cyls.find((o) => o.h > 1.5)
    assert.ok(pole.r < 0.04)
    assert.ok(pole.y - pole.h / 2 < ground(X, Z))
    near(pole.y + pole.h / 2, 2.49)
    assert.ok(cyls.some((o) => o.y - o.h / 2 < 2.49 && o.y + o.h / 2 > 2.5))
  }
})

test('plants every leg and plinth on level and sloping ground', () => {
  for (const ground of slopes) {
    const feet = draw(ground).boxes.filter((o) => o.y - o.h / 2 < ground(o.x, o.z) + 0.01)
    // Four chairs and the table have four legs, the bench six, the stone two plinths.
    assert.equal(feet.length, 28)
    for (const o of feet)
      for (const [x, y, z] of corners(o)) if (y < o.y) assert.ok(y < ground(x, z))
  }
})

test('fits the timber bench and its raised arms into 2.1 by 0.59 m', () => {
  const { boxes, seats } = draw()
  const parts = boxes.filter((o) => o.z < 149)
  const points = parts.flatMap(corners)
  const z = points.map((p) => p[2]),
    x = points.map((p) => p[0])
  near(Math.max(...z) - Math.min(...z), 2.1)
  assert.ok(Math.max(...x) <= -123.24 + 0.295 + 1e-6)
  assert.ok(Math.min(...x) >= -123.24 - 0.295 - 1e-6)
  const arms = parts.filter((o) => o.d > 0.45 && o.y > seats[4].y + 0.15)
  assert.equal(arms.length, 2)
  // A seated character stays between the arms.
  for (const o of arms) assert.ok(Math.abs(o.z - 146.4) - o.w / 2 >= seats[4].w / 2 - 1e-6)
  const back = parts.filter((o) => o.w > 1.5 && o.y > seats[4].y)
  assert.ok(back.length >= 4)
  for (const o of back) assert.ok(o.x > -123.24 + 0.15)
})

test('rounds both ends of the limestone seat', () => {
  const { cyls, seats } = draw()
  const stone = seats[5]
  const ends = cyls.filter((o) => Math.abs(o.y + o.h / 2 - stone.y) < 1e-6)
  assert.equal(ends.length, 2)
  for (const o of ends) {
    near(o.r, 0.26)
    near(o.x, -118.15)
    near(Math.abs(o.z - 152.1) + o.r, 1.48)
  }
})

test('a walker can stand by and reach every seat', () => {
  const { contacts, seats } = draw()
  const obstacle = (x, z, y) => contacts.hits(x, z, 0.015, y - 0.03, y + 0.03)
  for (const [i, seat] of seats.entries()) {
    // Reach a chair from its open side, and a bench from the front. The
    // aisle between the stone bench and the east chair is 0.85 m wide.
    const p = i < 4 ? beside(seat, 0.72, -0.08) : beside(seat, 0, 0.62)
    assert.ok(!contacts.hits(p.x, p.z, 0.22, grade, grade + 1.8))
    assert.equal(benchInReach(seats, p, grade, 1.65, obstacle), seat)
  }
})

test('blocks the tabletop, pole and seat backs', () => {
  const { contacts, seats } = draw()
  const obstacle = (x, z, y) => contacts.hits(x, z, 0.015, y - 0.03, y + 0.03)
  assert.ok(contacts.hits(X + 0.3, Z + 0.3, 0.05, grade, grade + 1.8))
  assert.ok(contacts.hits(X, Z, 0.05, grade + 1.2, grade + 1.5))
  // Leave the space for knees under the tabletop.
  assert.ok(!contacts.hits(X + 0.3, Z + 0.3, 0.05, grade + 0.1, grade + 0.6))
  for (const seat of seats.slice(0, 5)) {
    const p = beside(seat, 0, -0.54)
    assert.notEqual(benchInReach(seats, p, grade, 1.65, obstacle), seat)
  }
})

test('stays a small addition to the furniture batch', () => {
  const { boxes, cyls, quads } = draw()
  assert.ok(boxes.length * 12 + cyls.length * 96 + quads.length * 2 < 2400)
})

test('the rim and inner fabric stop a high camera without filling the space below the parasol', () => {
  const { contacts } = draw()
  for (const [r, y] of [
    [1.28, 1.94],
    [0.55, 2.23],
  ]) {
    assert.ok(contacts.hits(X + r, Z, 0.05, y - 0.03, y + 0.04))
    assert.ok(!contacts.hits(X + r, Z, 0.05, 1.21, 1.73))
  }
})

test('the clipped bank starts beyond the through path and stops short of the service lane', async () => {
  const { bridgeBank } = await import('../src/world/bridge/bridgeShade')
  const contacts = createContacts(),
    shrubs = []
  bridgeBank(
    {
      steps: { shrubs },
      contacts,
      shape() {},
      box() {},
      quad() {},
      fine(f) {
        f()
      },
    },
    level,
  )
  assert.ok(shrubs.length > 20)
  for (let z = 151.4; z < 164.21; z += 0.25) {
    assert.ok(contacts.hits(-112.69, z, 0.15, grade, grade + 1.8))
    assert.ok(!contacts.hits(-111.7, z, 0.41, grade, grade + 1.8))
  }
  for (let x = -117.1; x < -109; x += 0.1)
    assert.ok(!contacts.hits(x, 149.7, 0.55, grade, grade + 1.8))
})

test('the simulator can reach four table seats and both benches on the measured grade', async () => {
  const { grid } = await import('./terrainFixture')
  const { contacts, chairs, benches } = draw(grid.elevation)
  assert.equal(chairs.length, 4)
  assert.equal(benches.length, 2)
  const ground = Object.assign((x, z) => grid.elevation(x, z), { contacts, chairs })
  const obstacle = (x, z, y) => contacts.hits(x, z, 0.015, y - 0.03, y + 0.03)
  for (const seat of [...chairs, ...benches]) {
    const p = chairs.includes(seat) ? beside(seat, 0.72, -0.08) : beside(seat, 0, 0.62)
    const actual =
      patioChair(ground, p, 1.65) ?? benchInReach(benches, p, ground(p.x, p.z), 1.65, obstacle)
    assert.equal(actual, seat)
  }
})
