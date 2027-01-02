import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { inside } from '../src/gameplay/geo'
import { surfaces, entrySurfaces } from '../src/world/grounds/surfaces'
import { plantStoreWalk, westCanopy } from '../src/world/hameetman/hameetmanWalk'
import { createWorld } from '../rooms/world'
import { acceptMove } from '../rooms/motion'
import { arrivalBlock, staticBlock, flightBlock, ground } from '../rooms/playfield'

function painting(atlas) {
  const draws = []
  let ring
  const c = new Proxy(
    {
      beginPath() {
        ring = []
      },
      moveTo(x, z) {
        ring.push([x, z])
      },
      lineTo(x, z) {
        ring.push([x, z])
      },
      fill() {
        draws.push({ ring, color: this.fillStyle })
      },
      fillRect(x, z, w, d) {
        draws.push({
          ring: [
            [x, z],
            [x + w, z],
            [x + w, z + d],
            [x, z + d],
          ],
          color: this.fillStyle,
        })
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  if (atlas) surfaces(c, data, true)
  else entrySurfaces(c)
  return (x, z) => draws.findLast((q) => inside(q.ring, x, z))?.color
}

test.each([false, true])(
  'the two lawns flank the store approach on the terrain and map (atlas %s)',
  (atlas) => {
    const at = painting(atlas)
    for (const [x, z] of [
      [122.7, 72.55],
      [129.4, 77.3],
      [118, 69],
      [115.4, 78.4],
      [126, 83],
    ])
      expect(at(x, z), [x, z].join()).toBe('#83a755')
    // Check both edges of the surveyed 2.6 m wide section, including
    // where the old planting polygon cut across its north edge.
    const [line, width] = data.paths[444]
    const [x, z] = line[2],
      dx = line[3][0] - x,
      dz = line[3][1] - z,
      h = Math.hypot(dx, dz)
    for (let i = 0; i <= 80; i++)
      for (const d of [-width / 2, 0, width / 2]) {
        const u = x + (dx * i) / 80 - (dz * d) / h,
          v = z + (dz * i) / 80 + (dx * d) / h
        const color = at(u, v)
        expect(color, [u, v].join()).not.toBe('#83a755')
        if (i > 10 && i < 62 && d >= 0 && v > 74.55 && u > 117.55)
          expect(color, [u, v].join()).toBe(atlas ? '#fff9e9' : '#e1d1bb')
      }
  },
)
test('the pale and dark stems stand on opposite sides of the diagonal', () => {
  const trees = []
  const mulch = []
  plantStoreWalk(
    trees,
    () => {},
    (...disc) => mulch.push(disc),
  )
  expect(mulch).toHaveLength(2)
  expect(trees).toHaveLength(2)
  for (const [i, [x, z, k, h, , , forked, w]] of trees.entries()) {
    const [u, v, r] = mulch[i]
    expect([u, v]).toEqual([x, z])
    expect(r).toBeLessThan(1.18)
    expect(r).toBeGreaterThan(0.54)
    expect(k).toBe(3)
    expect(forked).toBe(false)
    expect(h).toBeCloseTo(i ? 5.22 : 10.1, 1)
    const crown = westCanopy(x, z)
    expect(w * h * crown.width).toBeGreaterThan(5)
    expect(w * h * crown.width).toBeLessThan(5.85)
    expect(painting(false)(x, z)).toBe('#83a755')
  }
})
test('shared arrivals respect both trunks and allow walking and riding on the full diagonal', () => {
  for (const [x, z] of [
    [122.7, 72.55],
    [129.4, 77.3],
  ])
    expect(staticBlock(x, z), [x, z].join()).toBe(true)
  expect(staticBlock(126, 83)).toBe(false)
  const [line, width] = data.paths[444]
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      dx = line[i][0] - x,
      dz = line[i][1] - z,
      h = Math.hypot(dx, dz)
    for (let j = 0; j <= Math.ceil(h * 4); j++) {
      const t = j / Math.ceil(h * 4)
      for (const d of [-width / 2, 0, width / 2]) {
        const u = x + t * dx - (dz * d) / h,
          v = z + t * dz + (dx * d) / h
        for (const bike of [true, false])
          expect(arrivalBlock(u, v, bike), [u, v, bike].join()).toBe(false)
      }
    }
  }
})

test('low room flight cannot pass through the two stems', () => {
  for (const [x, z] of [
    [122.7, 72.55],
    [129.4, 77.3],
  ]) {
    const y = ground(x, z) + 2.12
    expect(flightBlock({ x, z, y }), [x, z].join()).toBe(true)
    expect(flightBlock({ x: x - 0.73, z, y })).toBe(false)
    expect(flightBlock({ x, z, y: y + 11 })).toBe(false)
  }
})

test('an occupied arrival beside the eastern tree redirects clear of its curved side', () => {
  const player = { id: 1 }
  const target = {
    x: 130.4,
    z: 77.3,
    y: ground(130.4, 77.3),
    yaw: 3.14,
    pitch: 0,
    room: '',
    mode: 0,
  }
  const world = createWorld(Date.UTC(2026, 11, 28))
  const state = { world, carts: [], players: [player, { id: 2, pose: target }] }
  const { pose, correct } = acceptMove(state, player, { ...target }, 2000, true)
  expect(correct).toBe(true)
  expect(Math.hypot(pose.x - target.x, pose.z - target.z)).toBeGreaterThan(0.58)
  // A 12.5 cm edge is tangent here. The centre and the adjacent
  // centimetres hit the stem even though both end points miss it.
  expect(pose.x === 129.75 && Math.abs(pose.z - 77.3) < 0.045).toBe(false)
  for (let cm = 26; cm <= 34; cm++) expect(arrivalBlock(129.75, 77 + cm / 100)).toBe(true)
  expect(staticBlock(129.84, 77.3)).toBe(false)
})
