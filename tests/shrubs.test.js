import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { shrubGeometry } from '../src/world/grounds/shrubs'
import { hedge } from '../src/world/grounds/walkDetails'

test('hedges emit a reproducible, bounded layer of leaves on their own ground samples', () => {
  const shrubs = []
  const b = { steps: { shrubs }, shape() {} }
  hedge(b, (x, z) => 0.2 * x - 0.15 * z, 4, 7, -2, 1, 1.08, '#cf3564')
  expect(shrubs).toHaveLength(7)
  for (const [x, y, z, h] of shrubs) {
    expect(y).toBeCloseTo(0.2 * x - 0.15 * z)
    expect(h).toBeCloseTo(1.08)
  }
  const g = shrubGeometry()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  expect(min.y).toBeGreaterThanOrEqual(0)
  expect(max.y).toBeLessThan(1.17)
  for (const axis of ['x', 'z']) {
    expect(min[axis]).toBeGreaterThan(-0.85)
    expect(max[axis]).toBeLessThan(0.85)
  }
  expect(g.index.count / 3).toBeLessThanOrEqual(48)
  expect(g.attributes.position.array).toEqual(shrubGeometry().attributes.position.array)
  for (const n of g.attributes.normal.array) expect(Number.isFinite(n)).toBe(true)
})

test('leaf fronts agree with the softened shading normals', () => {
  const {
    index,
    attributes: { position, normal },
  } = shrubGeometry()
  const get = (a, i) => new Vector3().fromBufferAttribute(a, index.getX(i))
  for (let i = 0; i < index.count; i += 3) {
    const p = get(position, i)
    const face = get(position, i + 1)
      .sub(p)
      .cross(get(position, i + 2).sub(p))
    expect(face.dot(get(normal, i))).toBeGreaterThan(0)
  }
})
