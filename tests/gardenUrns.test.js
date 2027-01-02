import { test } from 'vitest'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { gardenUrns } from '../src/world/athenaeum/gardenUrns.js'

const up = new Vector3(0, 1, 0)
const sites = [55, 59.2]

// Records world-space vertices, triangle counts and contacts for each urn.
function record() {
  const urns = sites.map(() => ({ points: [], triangles: 0, geometries: [] }))
  const contacts = []
  const nearest = (z) => urns[Math.abs(z - sites[0]) < Math.abs(z - sites[1]) ? 0 : 1]
  gardenUrns({
    contacts: { circle: (...args) => contacts.push(args) },
    shape(g, x, y, z, w, h, d, color, ry = 0) {
      const urn = nearest(z),
        position = g.attributes.position
      urn.geometries.push(g)
      urn.triangles += (g.index?.count ?? position.count) / 3
      for (let i = 0; i < position.count; i++)
        urn.points.push(
          new Vector3()
            .fromBufferAttribute(position, i)
            .multiply(new Vector3(w, h, d))
            .applyAxisAngle(up, ry)
            .add(new Vector3(x, y, z)),
        )
    },
    quad(a, b, c, d) {
      const urn = nearest(a[2])
      urn.triangles += 2
      for (const p of [a, b, c, d]) urn.points.push(new Vector3(...p))
    },
  })
  return { urns, contacts }
}

test('garden urns stand on the paving within their size limits', () => {
  record().urns.forEach(({ points, triangles }, i) => {
    const heights = points.map((p) => p.y)
    const radii = points.map((p) => Math.hypot(p.x - 307.1, p.z - sites[i]))
    assert.ok(Math.abs(Math.min(...heights) + 0.83) < 1e-6)
    assert.ok(Math.abs(Math.max(...heights) - 0.73) < 1e-6)
    assert.ok(Math.max(...radii) <= 0.375)
    assert.ok(triangles > 0 && triangles < 900)
  })
})

test('garden urns share their geometry and block the walker', () => {
  const { urns, contacts } = record()
  assert.equal(urns[0].geometries.length, urns[1].geometries.length)
  urns[0].geometries.forEach((g, i) => assert.equal(g, urns[1].geometries[i]))
  assert.deepEqual(
    contacts,
    sites.map((z) => [307.1, z, 0.4, -0.86, 0.76]),
  )
})

test('garden urns build without contacts', () => {
  assert.doesNotThrow(() => gardenUrns({ shape() {}, quad() {} }))
})
