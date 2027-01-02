import { describe, test, expect } from 'vitest'
import { PlaneGeometry } from 'three'
import { surveyNormals, terrainBuffers, terrainGrid } from '../src/engine/terrainGrid'
import { lightMap } from '../src/engine/lighting'
import { lightTexel } from './lightTexel'

describe('terrain rendering uses the same triangles as movement', () => {
  test.each([3, 257])('keeps Three.js winding and the exact plane diagonal at %i columns', n => {
    const xs = Array.from({ length: n }, (_, i) => i * 0.82 - 40)
    const zs = Array.from({ length: n }, (_, i) => i * 0.34 + 8)
    const floor = (x,z) => Math.sin(x + z) / 4
    const mesh = terrainBuffers(xs, zs, floor)
    const plane = new PlaneGeometry(2000, 2000, n - 1, n - 1)
    for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
      plane.attributes.position.setXYZ(j*n+i, x, floor(x,z), z)
      plane.attributes.uv.setXY(j*n+i, .5 + x/2000, .5 - z/2000)
    }
    plane.computeVertexNormals()
    const same = (a,b) => expect(Buffer.from(a.buffer).equals(Buffer.from(b.buffer))).toBe(true)
    same(mesh.index.array, plane.index.array)
    for (const key of ['position','normal','uv']) same(mesh.attributes[key].array, plane.attributes[key].array)
    const { elevation } = terrainGrid(mesh)
    expect(elevation(xs[1], zs[1])).toBeCloseTo(floor(xs[1], zs[1]), 5)
  })
  test('rebuild normals for the displaced mountain plane in the original buffers', () => {
    const relief = new PlaneGeometry(60000, 60000, 300, 300).rotateX(-Math.PI / 2)
    const { position, normal } = relief.attributes
    for (let i = 0; i < position.count; ++i) {
      const x = position.getX(i),
        z = position.getZ(i)
      position.setY(
        i,
        Math.hypot(x, z) < 1100 ? -32 : Math.sin(x * 0.002) * 460 + Math.cos(z * 0.0002) * 125,
      )
    }
    const expected = relief.clone()
    expected.computeVertexNormals()
    surveyNormals(relief)
    expect(relief.attributes.normal).toBe(normal)
    expect(
      Buffer.from(normal.array.buffer).equals(Buffer.from(expected.attributes.normal.array.buffer)),
    ).toBe(true)
  })

  test('a compact light field still samples the same world extent and receiver height', () => {
    const map = lightMap([[125, 4, -125]], () => 1, [], true)
    expect(map.userData.window.z).toBe(2048)
    const center = Math.round(2048 * (.5 + 125/2000))
    expect(lightTexel(map, center, center, 0)).toBeGreaterThan(0)
    expect(lightTexel(map, center, center, 1)).toBe(105)
  })
})

test('terrain buckets find the same exact cell on both sides of irregular survey breaks', () => {
  const grid = terrainGrid(terrainBuffers([-1000,-2.01,-2,-1.999,0,104,1000],
    [-1000,-500,4,4.05,1000], (x,z) => x+z))
  for (const axis of [grid.xs, grid.zs]) {
    for (const k of axis) for (const offset of [-1e-9,0,1e-9]) {
      const v = k + offset
      const expected = Math.min(axis.length - 2, Math.max(0, axis.findLastIndex(x => x <= v)))
      expect(grid.cell(axis,v)).toBe(expected)
    }
  }
})
