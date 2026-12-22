import { Box3, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { buildEra, sitePoint } from '../src/history/site'
import { disposeModel } from '../src/history/miniature'

test('west faces the reflecting pool and north is left from the old steps', () => {
  expect(sitePoint(17.5, 0, 92.25)).toEqual([0, 0, 0])
  expect(sitePoint(-22, 1.33, 92)).toEqual([-0.25, 1.33, 39.5])
  expect(sitePoint(17.5, 0, 61.25)).toEqual([-31, 0, 0])
})

for (const date of [1910, 1957, 2026]) {
  test(date + ' fits the cutaway and releases its geometry and materials after a switch', () => {
    const part = buildEra(date, { surfaces: [], paths: [] }, () => 0)
    const bounds = new Box3().setFromObject(part)
    expect(bounds.getSize(new Vector3()).x).toBeGreaterThan(68)
    expect(bounds.getSize(new Vector3()).z).toBeGreaterThan(69)
    expect(bounds.max.y).toBeGreaterThan(21)
    expect(bounds.max.y).toBeLessThan(30)
    expect(bounds.min.y).toBeGreaterThanOrEqual(-7)
    expect(part.children.length).toBeLessThan(20)
    const disposable = new Set()
    let triangles = 0
    for (const m of part.children) {
      disposable.add(m.geometry)
      disposable.add(m.material)
      const vertices = m.geometry.getAttribute('position')
      triangles += ((m.geometry.index?.count ?? vertices.count) / 3) * (m.count ?? 1)
      expect(vertices.array.every(Number.isFinite)).toBe(true)
      if (m.isInstancedMesh) {
        disposable.add(m)
        expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
      }
    }
    expect(triangles).toBeLessThan(180000)
    for (const resource of disposable)
      resource.addEventListener('dispose', () => disposable.delete(resource))
    disposeModel(part)
    expect(disposable.size).toEqual(0)
    expect(part.children).toHaveLength(0)
  })
}
