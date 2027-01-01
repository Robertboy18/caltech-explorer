import { test, expect } from 'vitest'
import { streetObjects } from '../src/world/grounds/streets'
import { createContacts } from '../src/gameplay/contacts'
import { grid, walk } from './terrainFixture'
import { arrivalBlock, flightBlock } from '../rooms/playfield'
import data from '../public/data/campus.json'

const g = grid.elevation
const poles = [
  [358.11, -19.28],
  [361.37, -23.12],
  [382.05, -19.53],
  [378.39, -22.98],
  [358.19, -6.77],
  [361.66, -2.36],
  [382.07, -7],
  [378.75, -2.02],
  [-40.6, 190.05],
  [-46.12, 190.12],
  [-33.4, 206.67],
  [-57.9, 207.38],
]
const contacts = createContacts()
streetObjects({ box() {}, cyl() {}, contacts }, g)
test('four mast pairs at Hill and four poles at Cahill leave the former obstruction open', () => {
  for (const [x, z] of poles) {
    const y = g(x, z)
    expect(contacts.hits(x, z, 0.12, y + 0.05, y + 1.15), [x, z].join(',')).toBe(true)
    expect(contacts.hits(x, z, 0.12, y + 3, y + 3.22)).toBe(true)
  }
  expect(contacts.hits(-35.5, 189, 0.46, -5, 9)).toBe(false)
})
test('walks and rides through both crossings clear the bases, buttons and heads', () => {
  for (const i of [834, 555, 836, 835, 518, 519, 783, 784, 370]) {
    const path = data.paths[i][0]
    let seen = 0
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [u, v] = path[j],
        n = Math.ceil(Math.hypot(u - a, v - b) / 0.16)
      for (let k = 0; k <= n; k++) {
        const x = a + ((u - a) * k) / n,
          z = b + ((v - b) * k) / n
        if (!(
          (x > 342 && x < 390 && z > -32 && z < 6) ||
          (x > -65 && x < -23 && z > 182 && z < 216)
        ))
          continue
        seen++
        const y = walk(x, z)
        expect(contacts.hits(x, z, 0.45, y, y + 2.1), [i, x, z].join(',')).toBe(false)
      }
    }
    expect(seen).toBeGreaterThan(0)
  }
})
test('high arms project over Hill and California without a clearance penalty below them', () => {
  for (const [x, z, u, v, t] of [
    [378.39, -22.98, 373.85, -22.98, 6.56],
    [361.66, -2.36, 366.48, -2.36, 6.56],
    [-46.12, 190.12, -46.12, 194.7, 6.35],
    [-33.4, 206.67, -33.4, 202.97, 6.62],
  ]) {
    const y = g(x, z)
    expect(contacts.hits(u, v, 0.14, y + t - 0.16, y + t + 0.1)).toBe(true)
    expect(contacts.hits(u, v, 0.32, y, y + 4.3)).toBe(false)
    expect(flightBlock({ x: u, z: v, y: y + t })).toBe(true)
  }
  for (const [x, z] of poles) {
    expect(arrivalBlock(x, z), [x, z].join(',')).toBe(true)
    expect(flightBlock({ x, z, y: g(x, z) + 2 })).toBe(true)
  }
  expect(arrivalBlock(-35.53, 188.77)).toBe(false)
})

test('17 signal heads share the street phase by axis with no giant sign above the drive', async () => {
  const { crossingLights } = await import('../src/world/grounds/crossingSignals')
  const lights = [],
    signs = []
  crossingLights(lights, g, (...p) => signs.push(p))
  expect(lights).toHaveLength(51)
  expect(signs).toHaveLength(3)
  for (const [x, , z, , name, w, h] of signs) {
    expect(x).toBeGreaterThan(357)
    expect(z).toBeLessThan(0)
    expect(name).toBe('HILL AVE')
    expect(w).toBeLessThan(1)
    expect(h).toBeLessThan(0.32)
  }
  let elevated = 0
  for (let i = 0; i < lights.length; i += 3) {
    const [x, y, z, a, axis] = lights[i + 1]
    expect(axis).toBe(Math.abs(Math.sin(a)) > 0.5 ? 1 : 0)
    expect(contacts.hits(x, z, 0.08, y - 0.01, y + 0.01)).toBe(true)
    if (y - g(x, z) > 5) {
      elevated++
      expect(axis).toBe(x < 0 ? 1 : 0)
    }
  }
  expect(elevated).toBe(4)
})

test('all four overhead arms and seven lamp supports remain in the 200 m draw range', async () => {
  const { Batch } = await import('../src/engine/build')
  const { finishTable } = await import('../src/materials/finishTable')
  const { cylinderLOD } = await import('../src/engine/packedGeometry')
  const { tileMesh } = await import('../src/engine/distance')
  const { crossingPosts } = await import('../src/world/grounds/crossingSignals')
  const { CylinderGeometry, Scene, Vector3 } = await import('three')
  const b = new Batch(null, [])
  b.posts = []
  crossingPosts(b, () => 0)
  const scene = new Scene()
  tileMesh(
    scene,
    b.mesh(finishTable()),
    86,
    b.posts,
    cylinderLOD(new CylinderGeometry(1, 1, 1, 24)),
  )
  // A pitched arm section has faces on both sides of its centre. Each
  // support must retain the same triangles as an eye-height approach.
  function stats(alt) {
    let lamp = 0,
      arm = 0,
      all = 0
    for (const m of scene.children) {
      m.userData.range?.(
        new Vector3(m.geometry.boundingSphere.center.x, alt, m.geometry.boundingSphere.center.z),
        false,
        false,
        1,
      )
      const {
        index,
        attributes: { position: p },
        drawRange: { start, count },
      } = m.geometry
      for (let i = start; i < Math.min(start + count, index.count); i += 3) {
        const y = [0, 1, 2].map((j) => p.getY(index.getX(i + j)))
        const lo = Math.min(...y),
          hi = Math.max(...y)
        if (lo > 9 && hi < 9.16) lamp++
        // The tiny visors and lens rims also span these elevations. Only
        // arm side faces bridge over a metre of roadway in this band.
        if (lo > 5 && hi < 6.7) {
          const [a, b, c] = [0, 1, 2].map((j) => index.getX(i + j))
          const span = (axis) =>
            Math.max(p[axis](a), p[axis](b), p[axis](c)) -
            Math.min(p[axis](a), p[axis](b), p[axis](c))
          if (Math.max(span('getX'), span('getZ')) > 1) arm++
        }
        all++
      }
    }
    return { lamp, arm, all }
  }
  const near = stats(2),
    far = stats(200)
  expect(near.lamp).toBe(7 * 12)
  expect(far.lamp).toBe(near.lamp)
  expect(near.arm).toBe(12 * 8)
  expect(far.arm).toBe(near.arm)
  expect(far.all).toBeLessThan(near.all)
})
