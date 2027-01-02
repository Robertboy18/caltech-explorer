import { describe, expect, test } from 'vitest'
import * as T from 'three'
import { tolmanPorch } from '../src/world/tolman/tolmanPorch.js'

const white = '#f8f6ed',
  glass = '#343838'
const face = -89.72,
  pavement = 4.95,
  spring = 6.16
const arches = [-235.16, -232.59, -230.02]

// Only box and quad exist here. A tread, bench or contact would throw.
function record() {
  const boxes = [],
    quads = []
  tolmanPorch({
    box(x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) {
      const m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
        new T.Vector3(w, h, d),
      )
      const points = []
      for (const u of [-0.5, 0.5])
        for (const v of [-0.5, 0.5])
          for (const t of [-0.5, 0.5]) points.push(new T.Vector3(u, v, t).applyMatrix4(m))
      boxes.push({ x, y, z, w, h, d, c, rz, rx, points })
    },
    quad(...a) {
      const points = a.slice(0, 4).map((p) => new T.Vector3(...p))
      const [p, q, r, s] = points
      // Both triangles, wound as Batch.corners writes them.
      const normals = [
        [p, q, r],
        [p, r, s],
      ].map(([i, j, k]) => j.clone().sub(i).cross(k.clone().sub(i)))
      const middle = points.reduce((sum, v) => sum.add(v), new T.Vector3()).divideScalar(4)
      quads.push({ points, normals, middle, c: a[4] })
    },
  })
  return { boxes, quads }
}

const { boxes, quads } = record()
const flat = (q, x) => q.points.every((p) => Math.abs(p.x - x) < 1e-6)
const facing = (q, axis, s) => q.normals.every((n) => n.clone().normalize()[axis] * s > 0.999)
const wall = quads.filter((q) => q.c === white && flat(q, face))
const covers = (q, z, y) => {
  const turns = q.points.map((p, i) => {
    const n = q.points[(i + 1) % 4]
    return (n.z - p.z) * (y - p.y) - (n.y - p.y) * (z - p.z)
  })
  return turns.every((v) => v >= -1e-9) || turns.every((v) => v <= 1e-9)
}
const solid = (list, z, y) => list.some((q) => covers(q, z, y))

describe('Tolman-Bacher west arcade', () => {
  test('leaves three evenly spaced openings in a closed white wall', () => {
    const fronts = quads.filter((q) => facing(q, 'x', -1) && q.middle.x < face + 0.3)
    for (const z of arches) {
      let left = z,
        right = z
      while (!solid(fronts, left, spring - 0.06) && z - left < 2) left -= 0.002
      while (!solid(fronts, right, spring - 0.06) && right - z < 2) right += 0.002
      expect(right - left).toBeGreaterThan(1.95)
      expect(right - left).toBeLessThan(2.08)
      expect((left + right) / 2).toBeCloseTo(z, 2)
      let crown = spring + 0.4
      while (!solid(wall, z, crown) && crown < 8) crown += 0.002
      expect(Math.abs(crown - 7.13)).toBeLessThan(0.01)
    }
    for (const z of [-236.63, -236.4, -233.875, -231.305, -228.8, -228.55])
      for (const y of [pavement, 6, spring, 7.2]) expect(solid(wall, z, y)).toBe(true)
  })

  test('uses eight to ten segments for each arch', () => {
    for (const z of arches) {
      const spandrels = wall.filter(
        (q) => Math.abs(q.middle.z - z) < 1.04 && q.points.every((p) => p.y >= spring - 1e-6),
      )
      expect(spandrels.length).toBeGreaterThanOrEqual(8)
      expect(spandrels.length).toBeLessThanOrEqual(10)
    }
  })

  test('winds every bright face out of the masonry', () => {
    const bright = quads.filter((q) => q.c === white)
    expect(bright.length).toBeGreaterThan(60)
    for (const q of bright) {
      if (flat(q, face)) {
        expect(facing(q, 'x', -1)).toBe(true)
        continue
      }
      if (q.points.every((p) => Math.abs(p.x - q.points[0].x) < 1e-6)) {
        expect(facing(q, 'x', 1)).toBe(true)
        continue
      }
      // Jambs and soffits look into their own opening.
      const z = arches.reduce((a, c) =>
        Math.abs(c - q.middle.z) < Math.abs(a - q.middle.z) ? c : a,
      )
      const inward = new T.Vector3(0, Math.min(0, spring - q.middle.y), z - q.middle.z)
      for (const n of q.normals) expect(n.dot(inward)).toBeGreaterThan(0)
    }
  })

  test('has no collapsed or unbounded faces', () => {
    for (const q of quads) for (const n of q.normals) expect(n.length()).toBeGreaterThan(1e-5)
    for (const { points } of [...quads, ...boxes])
      for (const p of points) expect(p.toArray().every(Number.isFinite)).toBe(true)
  })

  test('closes the back and both sides with shaded timber', () => {
    const timber = quads.filter((q) => q.c !== white)
    const back = timber.filter((q) => facing(q, 'x', -1) && q.middle.x > -87.3)
    for (const z of [-236.5, ...arches, -228.7])
      for (const y of [5.3, 6.5, 7.6]) expect(solid(back, z, y)).toBe(true)
    // Behind the face of the retained door, in front of the old wall.
    for (const q of back)
      for (const p of q.points) {
        expect(p.x).toBeGreaterThan(-87.26)
        expect(p.x).toBeLessThan(-87.175)
      }
    expect(timber.some((q) => facing(q, 'z', 1) && q.middle.z < -236.6)).toBe(true)
    expect(timber.some((q) => facing(q, 'z', -1) && q.middle.z > -228.6)).toBe(true)
  })

  test('marks the spring line in each opening', () => {
    for (const z of arches)
      expect(
        boxes.some((q) => Math.abs(q.z - z) < 1e-6 && Math.abs(q.y - spring) < 1e-6 && q.d > 1.9),
      ).toBe(true)
  })

  test('stays behind the mapped edge below the eave', () => {
    for (const { points } of [...quads, ...boxes])
      for (const p of points)
        if (p.x > -90.3 && p.z > -236.6 && p.z < -228.6 && p.y < 7)
          expect(p.x).toBeGreaterThanOrEqual(face - 1e-6)
  })
})

describe('Tolman-Bacher porch roof', () => {
  const roof = boxes.filter((q) => q.rz && q.d > 8)

  test('follows the surveyed slope from the eave to the house', () => {
    expect(roof.length).toBeGreaterThan(0)
    const points = roof.flatMap((q) => q.points)
    const low = Math.min(...points.map((p) => p.x)),
      high = Math.max(...points.map((p) => p.x))
    expect(low).toBeLessThan(face)
    expect(low).toBeGreaterThan(face - 0.5)
    expect(high).toBeGreaterThan(-87.175)
    for (const q of roof) {
      expect(Math.tan(q.rz)).toBeCloseTo(0.2275, 4)
      expect(Math.abs(q.y - (0.2275 * q.x + 27.666))).toBeLessThan(0.15)
    }
  })

  test('meets both wings and shows short rafters below the visor', () => {
    for (const q of roof) {
      expect(q.z - q.d / 2).toBeLessThan(-236.64)
      expect(q.z + q.d / 2).toBeGreaterThan(-228.57)
    }
    const tails = boxes.filter((q) => q.rz && q.w < 0.5)
    expect(tails.length).toBeGreaterThan(10)
    for (const q of tails) {
      expect(Math.min(...q.points.map((p) => p.x))).toBeLessThan(face - 0.15)
      expect(Math.min(...q.points.map((p) => p.y))).toBeGreaterThan(pavement + 2)
    }
  })
})

describe('Tolman-Bacher west windows', () => {
  const panes = boxes.filter((q) => q.c === glass && q.h > 1)
  const near = (x, z) => panes.filter((q) => Math.hypot(q.x - x, q.z - z) < 0.2)

  test('places two groups on each wing and none across the loggia', () => {
    expect(panes).toHaveLength(4)
    for (const x of [-94.2, -91.6]) expect(near(x, -236.62)).toHaveLength(1)
    for (const z of [-226.5, -224.4]) expect(near(-90.7, z)).toHaveLength(1)
    for (const q of panes) expect(q.x > -90 && q.z > -236.5 && q.z < -228.6).toBe(false)
  })

  test('measures the sills from the pavement', () => {
    const sills = boxes.filter((q) => q.c === white && q.h < 0.1)
    expect(sills).toHaveLength(4)
    for (const q of sills) {
      expect(q.y - pavement).toBeGreaterThan(0.9)
      expect(q.y - pavement).toBeLessThan(1.2)
    }
  })

  test('four small openings form a diamond over vertically paired slots', () => {
    const openings = quads.filter((q) => q.c === glass && q.middle.y > 8.5 && q.middle.x < -90.6)
    expect(openings).toHaveLength(4)
    const positions = openings.map((q) =>
      [q.middle.z + 225.38, q.middle.y].map((v) => +v.toFixed(2)),
    )
    expect(positions).toEqual(
      expect.arrayContaining([
        [-0.22, 8.84],
        [0, 8.99],
        [0.22, 8.84],
        [0, 8.69],
      ]),
    )
    expect(openings.every((q) => facing(q, 'x', -1))).toBe(true)
    const slots = boxes.filter((q) => !q.rz && q.y > 8 && q.x < -90.6)
    for (const q of slots) expect(q.z).toBe(-225.38)
  })

  test('keeps the vent and slits inside the west gable', () => {
    const vents = boxes.filter((q) => q.y > 8 && q.x < -90.6)
    const lips = vents.filter((q) => Math.abs(q.rz - Math.PI / 4) < 1e-6)
    expect(lips).toHaveLength(4)
    for (const q of lips) {
      const offset = q.points.map((p) => p.z)
      expect(Math.max(...offset) - Math.min(...offset)).toBeGreaterThan(0.17)
      expect(Math.max(...q.points.map((p) => Math.abs(p.y - q.y)))).toBeLessThan(0.021)
    }
    expect(vents.filter((q) => !q.rz)).toHaveLength(2)
    for (const q of vents)
      for (const p of q.points)
        expect(p.y).toBeLessThan(8.15 + 1.222 * (1 - Math.abs(p.z + 225.38) / 3.19))
  })
})
