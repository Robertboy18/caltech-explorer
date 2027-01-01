import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { beaverLeg } from '../src/gameplay/beaverLeg'

test('posed legs keep the normals of their faces without recomputing through Three', () => {
  const recompute = vi.spyOn(T.BufferGeometry.prototype, 'computeVertexNormals')
  const { mesh, pose } = beaverLeg([0.15, 0.9, 0])
  const normal = mesh.geometry.attributes.normal
  try {
    for (let i = 0; i < 200; i++) {
      const a = i * 0.31
      const knee = [0.17, 0.55 + 0.12 * Math.sin(a), -0.2 + 0.16 * Math.cos(a)]
      const foot = [0.19, 0.16 + 0.2 * Math.cos(a * 1.7), -0.05 + 0.2 * Math.sin(a)]
      const version = mesh.geometry.attributes.normal?.version ?? 0
      pose(knee, foot, 0.11 + 0.02 * Math.sin(a * 0.4))
      expect(recompute).not.toHaveBeenCalled()
      const posed = mesh.geometry.attributes.normal
      expect(posed.version).toBeGreaterThan(version)
      // Three's own routine gives the reference, on a copy of the pose.
      const reference = mesh.geometry.clone()
      reference.computeVertexNormals()
      recompute.mockClear()
      expect(posed.array).toEqual(reference.attributes.normal.array)
    }
    // The same buffer serves every frame.
    expect(mesh.geometry.attributes.normal).toBe(normal)
  } finally {
    recompute.mockRestore()
  }
})
