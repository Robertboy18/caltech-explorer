import { Ray, Scene, Vector3 } from 'three'
import campus from '../public/data/campus.json'
import { Batch, structure } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { placeBuilding } from '../src/world/kit/foundations'
import { roofDetails } from '../src/world/kit/roofDetails'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

// Intersect the actual unindexed triangles, including equipment and glass.
// A test against the design table alone cannot catch a generic lid drawing
// across a lower wing, or a second set of rooftop fixtures.
export function roofSamples(code) {
  const o = structuredClone(campus.buildings.find((b) => b.code === code))
  placeBuilding(o, grid.elevation)
  const steps = Object.assign(stepIndex(), {
    contacts: createContacts(),
    bench() {},
    chairs: [],
    shrubs: [],
    blooms: [],
  })
  const wall = new Batch(steps, []),
    glass = new Batch(),
    extras = new Batch(steps, [])
  structure(wall, o, grid.elevation, glass, new Scene(), extras)
  roofDetails(wall, o)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    pt = new Vector3()
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  function top(x, z) {
    ray.origin.set(x, 200, z)
    let y = -Infinity
    for (const { p, count } of [wall, glass, extras]) {
      for (let j = 0; j < count * 3; j += 9) {
        a.fromArray(p, j)
        b.fromArray(p, j + 3)
        c.fromArray(p, j + 6)
        if (ray.intersectTriangle(a, b, c, false, pt)) y = Math.max(y, pt.y)
      }
    }
    return y
  }
  return { o, top, wall, glass, extras }
}

// The same highest-triangle query, with the triangles sorted into plan cells
// so a dense grid over a whole building stays quick.
export function topSurface({ wall, glass, extras }) {
  const cells = new Map()
  for (const { p, count } of [wall, glass, extras])
    for (let j = 0; j < count * 3; j += 9) {
      const points = [0, 3, 6].map((i) => new Vector3().fromArray(p, j + i))
      const xs = points.map((v) => v.x), zs = points.map((v) => v.z)
      for (let i = Math.floor(Math.min(...xs)); i <= Math.floor(Math.max(...xs)); i++)
        for (let k = Math.floor(Math.min(...zs)); k <= Math.floor(Math.max(...zs)); k++) {
          const key = i + ',' + k
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push(points)
        }
    }
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  const pt = new Vector3()
  return (x, z) => {
    ray.origin.set(x, 200, z)
    let y = -Infinity
    for (const [a, b, c] of cells.get(Math.floor(x) + ',' + Math.floor(z)) ?? [])
      if (ray.intersectTriangle(a, b, c, false, pt)) y = Math.max(y, pt.y)
    return y
  }
}

// Poses the room server's thin panels would reject although the browser
// allows them. The server tests eye-1..eye+.25 against each panel.
export function rejected(panels, blocked, xs, zs, [low, high]) {
  const found = []
  for (const x of xs)
    for (const z of zs)
      for (let y = low; y <= high; y += .04)
        if (panels.some(([l, r, t, d, lo, hi]) => x >= l && x <= r && z >= t && z <= d &&
            y - .995 < hi && y + .245 > lo) && !blocked(x, z, y)) found.push([x, z, y])
  return found.map((p) => p.map((v) => +v.toFixed(3)).join(' ')).slice(0, 8)
}

export const steps = (from, to, by) =>
  Array.from({ length: Math.floor((to - from) / by + 1e-6) + 1 }, (_, i) => from + i * by)
