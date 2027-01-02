import { Box3, Scene } from 'three'
import { describe, expect, test } from 'vitest'
import { eastFront, slidingDoors } from '../src/world/spalding/spalding'

const base = -0.55
const doorZ = 229.415

// Every box from eastFront, as world extents with heights above the base.
function record() {
  const boxes = []
  const box = (x, y, z, w, h, d, color, t = 0) => {
    const c = Math.abs(Math.cos(t)),
      s = Math.abs(Math.sin(t))
    const X = (w * c + d * s) / 2,
      Z = (w * s + d * c) / 2,
      v = y - base
    boxes.push({ x: [x - X, x + X], y: [v - h / 2, v + h / 2], z: [z - Z, z + Z], color })
  }
  eastFront({ box }, { base })
  return boxes
}

const boxes = record()
const inside = ([lo, hi], v) => v > lo && v < hi
const meets = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1e-4
const across = (h, z) => boxes.filter((o) => inside(o.y, h) && inside(o.z, z))
const east = (h, z) => Math.max(...across(h, z).map((o) => o.x[1]))
const west = (h, z) => Math.min(...across(h, z).map((o) => o.x[0]))

describe('Spalding ground storey ends', () => {
  test.each([
    [222.7, -160.37],
    [228.14, -160.37],
    [230.69, -158.47],
    [237.37, -158.47],
    [237.39, -160.2],
    [245.4, -160.2],
  ])('east face at z %f stands at x %f', (z, x) => {
    expect(east(1.5, z)).toBeCloseTo(x, 3)
  })

  test.each([
    [222.75, -212.69],
    [230.72, -212.69],
    [230.74, -214.23],
    [237.44, -214.23],
    [237.47, -210.87],
    [239.02, -210.87],
    [239.04, -212.48],
    [245.38, -212.48],
  ])('west face at z %f stands at x %f', (z, x) => {
    expect(west(1.5, z)).toBeCloseTo(x, 3)
  })

  test('the projections stop at a narrow cap below the upper wall', () => {
    expect(east(4.1, 234.04)).toBeCloseTo(-158.42, 3)
    expect(west(4.1, 234.04)).toBeCloseTo(-214.28, 3)
    for (const z of [231, 234.04, 237]) {
      expect(east(4.5, z)).toBeCloseTo(-160, 3)
      expect(west(4.5, z)).toBeCloseTo(-212.8, 3)
    }
  })

  test('the upper windows keep their places', () => {
    const glass = boxes.filter((o) => o.color === '#182c50')
    for (const end of [(o) => o.x[0] > -161, (o) => o.x[1] < -212]) {
      const centres = glass
        .filter(end)
        .map((o) => (o.z[0] + o.z[1]) / 2)
        .sort((a, b) => a - b)
      expect(centres).toHaveLength(3)
      ;[228.22, 234.04, 239.86].forEach((z, i) => expect(centres[i]).toBeCloseTo(z, 3))
    }
  })

  test('the east recess is clear between its jambs, back to the core', () => {
    const blocked = boxes.filter(
      (o) =>
        meets(o.x, [-161.99, -158]) &&
        meets(o.y, [0.1, 2.4]) &&
        meets(o.z, [doorZ - 1.055, doorZ + 1.055]),
    )
    expect(blocked).toEqual([])
    expect(east(1.3, doorZ)).toBeCloseTo(-162, 3)
    for (const s of [-1, 1]) {
      expect(east(1.3, doorZ + s * 1.07)).toBeCloseTo(-161.26, 3)
      expect(east(1.3, doorZ + s * 1.25)).toBeCloseTo(-161.325, 3)
    }
  })

  test('one threshold fills the opening', () => {
    const sills = boxes.filter((o) => o.color === '#b8ac98')
    expect(sills).toHaveLength(1)
    expect(sills[0].z[0]).toBeCloseTo(228.15, 3)
    expect(sills[0].z[1]).toBeCloseTo(230.68, 3)
    expect(sills[0].x[1]).toBeCloseTo(-160.31, 3)
  })

  test('the Facilities recess holds one framed leaf that reaches grade', () => {
    const leaves = boxes.filter((o) => o.color === '#344454')
    expect(leaves).toHaveLength(1)
    const [leaf] = leaves
    expect((leaf.z[0] + leaf.z[1]) / 2).toBeCloseTo(238.24, 3)
    expect(leaf.x[1]).toBeLessThan(-210.8)
    expect(leaf.y[0]).toBeLessThan(-1)
    expect(leaf.y[1]).toBeGreaterThan(2.1)
    // The frame stands proud of the leaf on both sides and across the head.
    for (const z of [leaf.z[0] - 0.04, leaf.z[1] + 0.04])
      expect(west(1.5, z)).toBeLessThan(leaf.x[0] - 0.01)
    expect(west(leaf.y[1] + 0.05, 238.24)).toBeLessThan(leaf.x[0] - 0.01)
  })

  test('differently coloured faces never share an outward plane', () => {
    const low = boxes.filter((o) => o.y[0] < 4.5)
    const clashes = low.flatMap((a, i) =>
      low
        .slice(i + 1)
        .filter(
          (b) =>
            a.color !== b.color &&
            meets(a.y, b.y) &&
            meets(a.z, b.z) &&
            ((a.x[1] > -162.5 && Math.abs(a.x[1] - b.x[1]) < 1e-4) ||
              (a.x[0] < -210.5 && Math.abs(a.x[0] - b.x[0]) < 1e-4)),
        ),
    )
    expect(clashes).toEqual([])
  })
})

describe('Spalding sliding pair', () => {
  function pair(extra) {
    const scene = new Scene()
    const update = slidingDoors(scene, () => base, extra)
    return {
      scene,
      run: (p) => {
        for (let i = 0; i < 10; i++) update(p, 0.1)
      },
    }
  }
  const extent = (leaf) => new Box3().setFromObject(leaf)

  test('the closed leaves meet in the middle and reach both jambs', () => {
    const { scene } = pair()
    const [north, south] = scene.children
    expect(north.position.z).toBeCloseTo(doorZ - 0.53)
    expect(south.position.z).toBeCloseTo(doorZ + 0.53)
    expect(north.position.y).toBe(base)
    expect(extent(north).max.z).toBeGreaterThanOrEqual(extent(south).min.z)
    expect(extent(north).min.z).toBeLessThan(doorZ - 1.06)
    expect(extent(south).max.z).toBeGreaterThan(doorZ + 1.06)
  })

  test('the leaves part into the solid walls, ahead of the core', () => {
    const { scene, run } = pair()
    run({ x: -158, z: doorZ })
    const [north, south] = scene.children.map(extent)
    expect(south.min.z - north.max.z).toBeGreaterThan(2.05)
    expect((south.min.z + north.max.z) / 2).toBeCloseTo(doorZ)
    expect(north.min.z).toBeGreaterThan(222.63)
    expect(south.max.z).toBeLessThan(237.38)
    for (const leaf of [north, south]) {
      expect(leaf.min.x).toBeGreaterThan(-162)
      expect(leaf.max.x).toBeLessThan(-160.37)
    }
    run({ x: -150, z: doorZ })
    expect(scene.children[1].position.z - scene.children[0].position.z).toBeCloseTo(1.06)
  })

  test.each([
    [-3.9, 1.06],
    [-3.7, 3.14],
    [3.7, 3.14],
    [3.9, 1.06],
  ])('the trigger is centred on the opening: %f m along gives %f', (offset, separation) => {
    const { scene, run } = pair()
    run({ x: -161.42, z: doorZ + offset })
    expect(scene.children[1].position.z - scene.children[0].position.z).toBeCloseTo(separation)
  })

  test('an extra pair still slides on its own axis', () => {
    const { scene, run } = pair([{ x: 10, z: 20, dx: 1, dz: 0, half: 1.06, height: 2.6 }])
    expect(scene.children).toHaveLength(4)
    run({ x: 10, z: 20 })
    const [north, south, a, b] = scene.children.map((leaf) => leaf.position)
    expect(south.z - north.z).toBeCloseTo(1.06)
    expect(b.x - a.x).toBeCloseTo(3.14)
    expect(b.z - a.z).toBeCloseTo(0)
  })
})
