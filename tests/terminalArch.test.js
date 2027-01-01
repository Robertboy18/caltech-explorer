import assert from 'node:assert/strict'
import { test } from 'vitest'
import { hallArcades, hallBarrier, hallContact } from '../src/world/hall/hallArcades'

const near = (a, b, tolerance = 1e-6) => Math.abs(a - b) <= tolerance

function draw() {
  const boxes = [],
    points = []
  hallArcades({
    box: (x, y, z, w, h, d) =>
      boxes.push([
        [x - w / 2, x + w / 2],
        [y - h / 2, y + h / 2],
        [z - d / 2, z + d / 2],
      ]),
    quad: (a, b, c, d) => points.push(a, b, c, d),
    vertex: (x, y, z) => points.push([x, y, z]),
  })
  return { boxes, points }
}
const { boxes, points } = draw()

const count = (...extents) =>
  boxes.filter((box) => box.every((side, i) => side.every((v, j) => near(v, extents[i][j])))).length

// The shell reaches both springings and leaves the opening clear. Moulding
// may stand slightly proud of the shell, so allow for it on each face.
function checkArch({ west, east, mid, radius, spring, top }) {
  const shell = points.filter(
    ([x, y, z]) =>
      x > west - 0.05 && x < east + 0.05 && Math.abs(z - mid) < radius + 0.01 && y < top + 0.01,
  )
  for (const x of [west, east])
    assert.ok(
      shell.some((p) => near(p[0], x)),
      `face at X ${x}`,
    )
  for (const z of [mid - radius, mid + radius])
    assert.ok(
      shell.some((p) => near(p[2], z)),
      `springing at Z ${z}`,
    )
  assert.ok(
    shell.some((p) => near(p[1], top)),
    `top at Y ${top}`,
  )
  for (const [x, y, z] of shell)
    assert.ok(
      Math.hypot(z - mid, Math.max(0, y - spring)) > radius - 0.1,
      `open at ${x}, ${y}, ${z}`,
    )
}

test('Dabney’s gallery ends in an arch between the wall and the last pier', () => {
  checkArch({ west: 5.42, east: 5.8, mid: 57.975, radius: 1.395, spring: 3.59, top: 5.67 })
  // The deck and terminal pier keep their places.
  assert.equal(count([-18.35, 5.8], [5.67, 5.93], [56.25, 60.05]), 1)
  assert.equal(count([5.42, 6.18], [-0.46, 5.67], [59.37, 60.05]), 1)
})

test('Dabney’s end arch blocks its spandrels and leaves the stair open', () => {
  for (const x of [5, 5.61, 6.2, 8]) assert.equal(hallContact(x, 57.95, 1.75, 0.3), undefined)
  assert.equal(hallContact(5.61, 56.7, 1.7, 0.3), 6.315)
  assert.equal(hallBarrier(5.61, 56.7, 1.7, 0.3), true)
  // Clear on either side of the shell.
  assert.equal(hallContact(5, 56.7, 1.7, 0.3), undefined)
  assert.equal(hallContact(6.2, 56.7, 1.7, 0.3), undefined)
  // A camera fits below the crown, not through it, and clears the cap.
  assert.equal(hallContact(5.61, 57.975, 0, 0.1, 4, 4.5), undefined)
  assert.equal(hallContact(5.61, 57.975, 0, 0.1, 4.9, 5.1), 6.315)
  assert.equal(hallContact(5.61, 57.975, 0, 0.1, 6.316, 8), undefined)
})

test('Linde’s gallery extends to an arch beside the Kellogg door', () => {
  checkArch({ west: 4.75, east: 5.37, mid: 125.94, radius: 1.46, spring: 3.25, top: 5.12 })
  assert.equal(count([3.25, 5.37], [5.12, 5.32], [123.8, 127.71]), 1)
  assert.equal(count([3.25, 5.37], [5.275, 5.385], [123.63, 123.97]), 1)
  assert.equal(count([3.63, 5.37], [-0.68, 5.12], [123.8, 124.48]), 1)
  assert.equal(count([3.26, 5.37], [-0.68, 5.12], [127.4, 127.71]), 1)
})

test('Linde’s end moulding stays clear of the door sill', () => {
  const end = points.filter(([x, , z]) => x > 4.6 && x < 5.6 && z > 124.4 && z < 127.5)
  assert.ok(end.length > 0)
  for (const [x] of end) assert.ok(x < 5.42)
})

test('Linde’s end blocks its cheeks and roof and leaves the walk open', () => {
  for (const x of [3.5, 4.2, 5.06, 6.04]) assert.equal(hallContact(x, 125.94, 1.75, 0.3), undefined)
  // The visitor can stand at the Kellogg door and north of the cheek.
  assert.equal(hallContact(6.04, 126.9, 1.7, 0.3), undefined)
  assert.equal(hallContact(4.4, 123.4, 1.7, 0.3), undefined)
  // A narrow probe finds no gap between the last pier and the cheek.
  for (const x of [3.3, 3.45, 3.6, 4.4, 5.3])
    assert.ok(near(hallContact(x, 124.1, 1.7, 0.05), 5.385))
  assert.equal(hallContact(3.4, 127.5, 1.7, 0.1), 5.385)
  assert.equal(hallContact(5.06, 124.6, 1.7, 0.3), 5.385)
  assert.equal(hallContact(4.2, 125.9, 0, 0.1, 5, 5.2), 5.385)
  assert.equal(hallContact(5.06, 125.94, 0, 0.1, 4.6, 4.9), 5.385)
  assert.equal(hallContact(5.06, 125.94, 0, 0.1, 3.6, 4.2), undefined)
  assert.equal(hallContact(4.2, 125.9, 0, 0.1, 5.39, 7), undefined)
})
