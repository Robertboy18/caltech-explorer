import * as T from 'three'
import { test, expect } from 'vitest'
import { grid } from './terrainFixture'
import { lilyPonds } from '../src/world/grounds/plazas'
import { waterLilies } from '../src/world/grounds/waterLilies'
import { ranges } from '../src/engine/distance'

test('both lily surfaces clear the ground along the stair wall and stay inside the coping', () => {
  for (const rim of lilyPonds) {
    const [l, r, t, d, mid] = rim
    const { y, x, z, geometry } = waterLilies(new T.Scene(), rim)
    expect(mid + 0.195 - y).toBeCloseTo(0.067)
    expect(x + geometry.parameters.width * 0.5).toBeCloseTo(r)
    expect(z - geometry.parameters.height * 0.5).toBeCloseTo(t)
    let highest = -Infinity
    for (let u = l + 0.14; u < r - 0.14; u += 0.12)
      for (let v = t + 0.14; v < d - 0.14; v += 0.12)
        highest = Math.max(highest, grid.elevation(u, v))
    expect(highest).toBeLessThan(y - 0.05)
  }
})

test('each bank uses two stable batches and contact shadows line up with the pads', () => {
  for (const rim of lilyPonds) {
    const scene = new T.Scene(),
      [l, r, t, d] = rim
    const { shade, y, x, z } = waterLilies(scene, rim)
    const { width, height, data } = shade.image
    const pads = scene.getObjectByName('Lily pads'),
      blooms = scene.getObjectByName('Water lilies')
    expect(scene.children).toHaveLength(2)
    expect(pads.count).toBeGreaterThan(1000)
    expect(blooms.count).toBeGreaterThan(4)
    let minDist = 1,
      minShade = 255,
      stalk = -Infinity
    const m = new T.Matrix4(),
      p = new T.Vector3()
    for (const mesh of [pads, blooms]) {
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        p.setFromMatrixPosition(m)
        const u = Math.floor((width * (p.x - l)) / (r - l)),
          v = Math.floor((height * (d - p.z)) / (d - t))
        minShade = Math.min(minShade, data[v * width + u])
        const pos = mesh.geometry.attributes.position
        for (let j = 0; j < pos.count; j++) {
          p.fromBufferAttribute(pos, j).applyMatrix4(m)
          minDist = Math.min(minDist, p.x - l, r - p.x, p.z - t, d - p.z)
        }
        if (mesh === blooms)
          stalk = Math.max(stalk, mesh.geometry.boundingBox.clone().applyMatrix4(m).min.y)
      }
    }
    expect(minDist).toBeGreaterThan(0.14)
    expect(minShade).toBeGreaterThan(190)
    expect(stalk).toBeLessThan(y)
    const cull = ranges(scene)
    cull(new T.Vector3(x, y + 4, z), true)
    expect(pads.visible).toBe(true)
    cull(new T.Vector3(x, y + 124, z), true)
    expect(pads.visible).toBe(false)
    cull(new T.Vector3(x, y + 124, z), false, undefined, false, true)
    expect(pads.visible).toBe(true)
  }
})
