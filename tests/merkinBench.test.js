import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach } from '../src/gameplay/benchReach'
import { merkinBench } from '../src/world/kerckhoff/merkinBench.js'

const X = 12,
  Z = -7

function draw(ground) {
  const boxes = [],
    seats = []
  const b = {
    box: (x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) =>
      boxes.push({ x, y, z, w, h, d, c, ry, rz, rx }),
    bench: (...args) => seats.push(args),
  }
  merkinBench(b, ground, X, Z)
  const timber = boxes.filter((o) => o.w > 1.9)
  const metal = boxes.filter((o) => o.w <= 1.9)
  const posts = metal.filter((o) => !o.rx && o.h > o.d)
  return { boxes, seats, timber, metal, posts }
}

const level = () => 3
const slopes = [
  level,
  (x) => 3 + 0.15 * (x - X),
  (x) => 3 - 0.15 * (x - X),
  (x, z) => 3 + 0.15 * (z - Z),
  (x, z) => 3 - 0.15 * (z - Z),
]

test('registers one 2 m seat facing south at sitting height', () => {
  const { seats, boxes } = draw(level)
  assert.equal(seats.length, 1)
  const [x, z, top, width, depth, yaw] = seats[0]
  assert.deepEqual([x, z, width, yaw], [X, Z, 2, 0])
  assert.ok(Math.abs(top - 3.46) < 1e-9)
  assert.ok(depth > 0.4 && depth < 0.6)
  assert.ok(boxes.length < 23)
})

test('has level seat slats and a slatted back reclined to the north', () => {
  const { seats, timber } = draw(level)
  const top = seats[0][2]
  const seat = timber.filter((o) => o.y < top)
  const back = timber.filter((o) => o.y > top).sort((a, c) => a.y - c.y)
  assert.ok(seat.length >= 4 && back.length >= 3)
  for (const o of seat) {
    assert.equal(o.rx, 0)
    assert.ok(Math.abs(o.y + o.h / 2 - top) < 1e-9)
  }
  for (const [i, o] of back.entries()) {
    assert.ok(o.rx < 0 && o.z < Z - 0.2)
    if (i) assert.ok(o.z < back[i - 1].z)
  }
})

test('has no arms', () => {
  const { seats, boxes } = draw(level)
  const top = seats[0][2]
  for (const o of boxes) if (o.y > top) assert.ok(o.z < Z - 0.2)
})

test('keeps two slender metal supports planted and joined on slopes', () => {
  for (const ground of slopes) {
    const { seats, posts } = draw(ground)
    const top = seats[0][2]
    assert.equal(posts.length, 2)
    assert.ok(posts[0].x < X && posts[1].x > X)
    for (const o of posts) {
      assert.ok(o.w < 0.1 && o.d < 0.1)
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          assert.ok(o.y - o.h / 2 < ground(o.x + (i * o.w) / 2, o.z + (j * o.d) / 2))
      // The post ends inside the seat bearer, which spans top-.085 to top-.035.
      const head = o.y + o.h / 2
      assert.ok(head >= top - 0.085 && head <= top - 0.035)
    }
  }
})

test('the backrest blocks a walker and a seat offer from within the hedge', () => {
  const contacts = createContacts()
  const seats = []
  merkinBench(
    { contacts, box() {}, bench: (x, z, y, w, d, yaw) => seats.push({ x, z, y, w, d, yaw }) },
    () => 1,
    X,
    Z,
  )
  const obstacle = (x, z, y) => contacts.hits(x, z, 0.015, y - 0.03, y + 0.03)
  assert.ok(contacts.hits(X, Z - 0.48, 0.22, 1, 2.8))
  assert.equal(benchInReach(seats, { x: X, z: Z - 0.48 }, 1, 1.65, obstacle), undefined)
  assert.equal(benchInReach(seats, { x: X, z: Z + 1.1 }, 1, 1.65, obstacle), seats[0])
})
