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
