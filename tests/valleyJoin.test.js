import { expect, test, vi } from 'vitest'
import { Object3D, Scene } from 'three'
import { terrainEdge } from '../src/engine/terrainGrid'
import { mountains } from '../src/engine/build'
import terrain from '../public/data/terrain.json'
import { grid } from './terrainFixture'

const suburbs = vi.hoisted(() => vi.fn())
vi.mock('../src/world/city/valleyEdge', () => ({ suburbs }))
suburbs.mockImplementation(() => new Object3D())

function tiles() {
  const scene = new Scene()
  mountains(scene, terrain, terrainEdge(grid))
  return scene.children.filter(t => t.geometry)
}

test('the regional terrain stops at the square campus boundary on all four sides', () => {
  const horizon = tiles()
  let intrusions = 0
  for (const { geometry: g } of horizon) {
    const p = g.attributes.position
    const ids = g.index.array
    for (let j = 0; j < ids.length; j += 3) {
      const a = ids[j], b = ids[j+1], c = ids[j+2]
      const x = p.getX(a) + p.getX(b) + p.getX(c)
      const z = p.getZ(a) + p.getZ(b) + p.getZ(c)
      if (Math.max(Math.abs(x), Math.abs(z)) < 3000) intrusions++
    }
  }
  expect(horizon.length).toBeGreaterThan(0)
  expect(intrusions).toBe(0)
})

test('every nonuniform ground edge has one exact, upward-facing neighbour across the join', () => {
  const { xs, zs, p: near, stride: w } = grid
  const p0 = (p,i) => [p.getX(i), p.getY(i), p.getZ(i)].join(',')
  const edges = new Set()
  for (const [count,start,step] of [
    [xs.length-1,0,1], [zs.length-1,w-1,w],
    [xs.length-1,w*zs.length-1,-1], [zs.length-1,w*(zs.length-1),-w],
  ]) {
    for (let n = 0, j = start; n < count; n++, j += step)
      edges.add(p0(near,j) + '/' + p0(near,j+step))
  }
  let reversed = 0, duplicates = 0, area = 0
  for (const { geometry: g } of tiles()) {
    const p = g.attributes.position
    const ids = g.index.array
    const rim = i => Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i))) === 1000
    for (let j = 0; j < ids.length; j += 3) {
      const a = ids[j], b = ids[j+1], c = ids[j+2]
      if (!rim(a) && !rim(b) && !rim(c)) continue
      const cross = (p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)) -
                    (p.getZ(c)-p.getZ(a))*(p.getX(b)-p.getX(a))
      if (!(cross > 0)) reversed++
      area += cross/2
      for (const [i,k] of [[a,b],[b,c],[c,a]]) if (rim(i) && rim(k)) {
        if (!edges.delete(p0(p,i) + '/' + p0(p,k))) duplicates++
      }
    }
  }
  expect(edges.size).toBe(0)
  expect(duplicates).toBe(0)
  expect(reversed).toBe(0)
  expect(area).toBeCloseTo(2400**2 - 2000**2, 2)
})

test('the profile height sampler follows the actual joining triangles, even on very short edges', () => {
  const horizon = tiles()
  const [,elevation] = suburbs.mock.lastCall
  let maxError = 0, checks = 0
  for (const { geometry: g } of horizon) {
    const p = g.attributes.position
    const ids = g.index.array
    for (let j = 0; j < ids.length; j += 3) {
      const a = ids[j], b = ids[j+1], c = ids[j+2]
      const x = (p.getX(a)+p.getX(b)+p.getX(c)) / 3
      const z = (p.getZ(a)+p.getZ(b)+p.getZ(c)) / 3
      const extent = Math.max(Math.abs(x), Math.abs(z))
      if (extent < 1000 || extent > 1200) continue
      const y = (p.getY(a)+p.getY(b)+p.getY(c)) / 3
      maxError = Math.max(maxError, Math.abs(elevation(x,z)-y))
      checks++
    }
  }
  expect(checks).toBe(2 * (grid.xs.length + grid.zs.length - 2) + 48)
  expect(maxError).toBeLessThan(0.0001)
})
