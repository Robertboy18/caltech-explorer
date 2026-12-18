import { Ray, Vector3 } from 'three'
import { test, expect } from 'vitest'
import { createContacts } from '../src/contacts'
import { obstruction } from '../src/navigation'
import { flightElevation } from '../src/motion'
import { flemingCannon } from '../src/fleming'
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
  return { vertices, blocked }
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
