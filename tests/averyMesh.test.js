import { expect, test } from 'vitest'
import * as T from 'three'
import { survey } from './terrainFixture'
import { groundMesh } from '../src/world/grounds/relief'
import { terrainGrid } from '../src/engine/terrainGrid'
import { groundTiles } from '../src/engine/groundTiles'
import { ranges } from '../src/engine/distance'

const patch = { west: 145, east: 169, north: -297, south: -276 }
// Reduced patches may leave the grid by up to 2 cm (see groundTiles).
const reducedBudget = 0.0201
const exact = 1e-5

const geometry = groundMesh(survey)
const grid = terrainGrid(geometry)
const scene = new T.Scene()
groundTiles(scene, new T.Mesh(geometry), grid)
const apply = ranges(scene)
const tiles = scene.children.filter(({ geometry: { boundingBox: box } }) =>
  box.max.x >= patch.west - 1 && box.min.x <= patch.east + 1 &&
  box.max.z >= patch.north - 1 && box.min.z <= patch.south + 1,
)

// Offsets keep the rays clear of grid lines, where two triangles share a hit.
const interior = [152.81, 154.39, 155.88, 156.515, 158.82, 164.65].flatMap((x) =>
  [-280.22, -290.13, -292.51, -293.8].map((z) => [x, z]),
)
const edges = [-0.0137, 0.0137].flatMap((d) => [
  [patch.west + d, -286.37],
  [patch.east + d, -286.37],
  [156.37, patch.north + d],
  [156.37, patch.south + d],
])
const probes = [...interior, ...edges, [155.8513, -279.1017]]

const ray = new T.Raycaster()
const down = new T.Vector3(0, -1, 0)
function mismatches(tolerance) {
  return probes.flatMap(([x, z]) => {
    ray.set(new T.Vector3(x, 200, z), down)
    const heights = ray.intersectObjects(tiles, false).map((hit) => hit.point.y)
    const expected = grid.elevation(x, z)
    return heights.length === 1 && Math.abs(heights[0] - expected) <= tolerance
      ? []
      : [{ x, z, expected, heights }]
  })
}

test('the refined grade beside Avery reaches the walking surface', () => {
  expect(Math.abs(grid.elevation(155.85, -279.1) - 3.65)).toBeLessThanOrEqual(0.03)
})

test('rendered ground near Avery matches the walking grid at both levels of detail', () => {
  apply(new T.Vector3(156, 2, -286), false, null, false, false)
  expect(mismatches(exact)).toEqual([])

  apply(new T.Vector3(2000, 2, 2000), false, null, false, false)
  expect(tiles.some((m) => m.userData.range && m.geometry.drawRange.start === 0)).toBe(true)
  expect(mismatches(reducedBudget)).toEqual([])
})

test('the campus survey, detail and full-draw tile agree on the very same surface', () => {
  const {p,index, stride, xs, zs} = grid
  // A local refinement must not introduce a single column in Pasadena.
  const baseCount = xs.length * zs.length
  expect(p.count).toBeGreaterThan(baseCount)
  expect(p.count - baseCount).toBeLessThan(2000)
  // The extra faces share the ordinary survey's attributes. Neither tile
  // can keep an old face passing straight through the new steps.
  const start = 6 * (stride - 1) * (zs.length - 1)
  expect(index.length).toBeGreaterThan(start)
  const extra = []
  const check = i => {
    const ids = [index[i],index[i+1],index[i+2]]
    const avg = fn => ids.reduce((s,v)=>s+fn(v),0)/3
    const x = avg(i=>p.getX(i)), z = avg(i=>p.getZ(i))
    expect(grid.elevation(x,z)).toBeCloseTo(avg(i=>p.getY(i)),5)
    extra.push(ids.join(','))
  }
  for(let i=start;i<index.length;i+=3) check(i)
  expect(grid.insets.some(p => xs[p.x0] === patch.west && xs[p.x1] === patch.east &&
    zs[p.z0] === patch.north && zs[p.z1] === patch.south)).toBe(true)
  const refined = new Uint8Array(baseCount)
  for(const inset of grid.insets) for(let j=inset.z0;j<inset.z1;j++)
    for(let i=inset.x0;i<inset.x1;i++) {
      refined[j*stride+i] = 1
      const k=6*(j*(stride-1)+i)
      check(k)
      check(k+3)
    }
  for (const [distance, full] of [[0,true], [0,false], [2000,false]]) {
    apply(new T.Vector3(156+distance,2,-286), false, null, false, full)
    const drawn = []
    for (const {geometry:g} of scene.children) {
      expect(g.attributes.position).toBe(p)
      const indices = g.index.array
      const {start,count} = g.drawRange
      for(let i=start;i<start+count;i+=3) {
        // Include every inserted triangle. A regraded cell can also
        // keep all three survey slots, even at the coarser draw range.
        const a = indices[i], b = indices[i+1], c = indices[i+2]
        const row = Math.floor(Math.min(a,b,c)/stride)
        const col = Math.min(a%stride,b%stride,c%stride)
        if (a >= baseCount || b >= baseCount || c >= baseCount || refined[row*stride + col])
          drawn.push(Array.from(indices.subarray(i,i+3)).join(','))
      }
    }
    expect(drawn.sort()).toEqual(extra.sort())
  }
})

test('the inserted perimeter takes its lighting from the adjoining tile', () => {
  const {p, xs, zs, stride, insets, cell} = grid
  const normal = i => new T.Vector3().fromBufferAttribute(geometry.attributes.normal,i)
  let largestAngle = 0
  for(const inset of insets) for(let k=inset.start;k<inset.start+inset.vertices;k++) {
    const x = p.getX(k), z = p.getZ(k)
    const vertical = x===xs[inset.x0] || x===xs[inset.x1]
    if (!vertical && z!==zs[inset.z0] && z!==zs[inset.z1]) continue
    const axis = vertical ? zs : xs, v = vertical ? z : x
    const i = cell(axis,v), ratio = (v-axis[i])/(axis[i+1]-axis[i])
    const first = vertical ? i*stride+xs.indexOf(x) : zs.indexOf(z)*stride+i
    const expected = normal(first).lerp(normal(first+(vertical?stride:1)),ratio)
    largestAngle = Math.max(largestAngle,normal(k).angleTo(expected))
  }
  expect(largestAngle).toBeLessThan(1e-5)
})
