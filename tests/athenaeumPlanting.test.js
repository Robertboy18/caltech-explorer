import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import * as T from 'three'
import { gardenBeds } from '../src/world/grounds/beds'
import { inside } from '../src/gameplay/geo'
import { athenaeumWalk, libraryPaving, surfaces } from '../src/world/grounds/surfaces'
import data from '../public/data/campus.json'

// The planting beds are seeded by reading the painted ground map, one random
// number for each green sample. Anything painted over a bed before that read
// shifts every shrub that follows, all over campus.

// The brick beside the west arcade, and points that the planting reads nearby.
const walk = [[298.2, 76], [296.62, 75.78], [298.2, 95], [300.6, 95], [298.2, 115], [304, 95]]
const brick = (color) => {
  const c = new T.Color(color)
  return c.r > c.g * 1.4 && c.r > c.b * 1.6
}

function recorder(events) {
  const state = {}
  return new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key]
      if (key === 'fillRect')
        return (x, z, w, d) => events.push({ color: target.fillStyle,
          has: (u, v) => u >= x && u <= x + w && v >= z && v <= z + d })
      if (key === 'getImageData')
        return (x, z, w, d) => {
          events.push({ read: true })
          const pixels = new Uint8ClampedArray(4 * w * d)
          // Planting green everywhere, so every sample in a bed is kept.
          for (let i = 0; i < pixels.length; i += 4) pixels.set([100, 128, 72, 255], i)
          return { data: pixels }
        }
      return () => ({ addColorStop() {} })
    },
  })
}
const covers = (event, x, z) => event.has?.(x, z) && brick(event.color)

test('the surveyed ground map has no brick beside the west arcade', () => {
  const events = []
  const context = recorder(events)
  surfaces(context, data)
  libraryPaving(context)
  for (const [x, z] of walk)
    expect(events.filter((event) => covers(event, x, z))).toEqual([])
})

test('the walk is still drawn on the atlas', () => {
  const events = []
  athenaeumWalk(recorder(events), true)
  expect(events.some((event) => event.color === '#fff9e9' && event.has(298.2, 95))).toBe(true)
})

const events = []
const meshes = []

beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => recorder([]) }),
  })
  const beds = data.surfaces.filter(([kind, ring]) => kind === 'Planting beds' &&
    ring.some(([x, z]) => x > 260 && x < 310 && z > 70 && z < 120))
  const run = gardenBeds({ add: (mesh) => meshes.push(mesh) },
    { surfaces: beds, visits: [] }, () => 0, recorder(events), () => false)
  while (!run.next().done);
})
afterAll(() => vi.unstubAllGlobals())

test('the planting reads the map before the brick walk is laid on it', () => {
  const read = events.findIndex((event) => event.read)
  expect(read).toBeGreaterThanOrEqual(0)
  for (const [x, z] of walk) {
    const laid = events.findIndex((event) => covers(event, x, z))
    expect(laid).toBeGreaterThan(read)
  }
})

test('the walk is dark enough for the terrain to treat it as paving', () => {
  // Above this linear green the soil shader redraws the grass edge from the
  // distance field, which was measured before the walk was there.
  const laid = events.filter((event) => walk.some(([x, z]) => covers(event, x, z)))
  expect(laid.length).toBeGreaterThan(0)
  for (const event of laid) expect(new T.Color(event.color).g).toBeLessThan(0.145)
})

test('no perennial stands on the brick', () => {
  const matrix = new T.Matrix4(), at = new T.Vector3()
  let near = 0
  for (const mesh of meshes)
    for (let i = 0; i < (mesh.count ?? 0); i++) {
      mesh.getMatrixAt(i, matrix)
      at.setFromMatrixPosition(matrix)
      if (at.x > 290 && at.x < 303 && at.z > 75 && at.z < 116) near++
      expect(at.x > 296.3 && at.x < 299.1 && at.z > 75 && at.z < 116.5).toBe(false)
    }
  expect(near).toBeGreaterThan(20)
})

test('low planting around the Linde Center marker stops short of its face and the sidewalk', () => {
  const bed=data.surfaces.filter(([kind,ring])=>kind==='Planting beds' &&
    ring.some(([x,z])=>Math.abs(x+156.77)<.02 && Math.abs(z-186.37)<.02))
  expect(bed).toHaveLength(1)
  const meshes=[]
  const run=gardenBeds({add:mesh=>meshes.push(mesh)}, {surfaces:bed,visits:[]},()=>0,recorder([]),()=>false)
  while(!run.next().done);
  const m=new T.Matrix4(), p=new T.Vector3(), size=new T.Vector3(), tip=new T.Vector3()
  let count=0
  for(const mesh of meshes) for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m)
    p.setFromMatrixPosition(m)
    if(p.x< -157 || p.x> -145 || p.z<182.85 || p.z>186.5) continue
    size.setFromMatrixScale(m)
    expect(size.y).toBeLessThan(.36)
    expect(Math.abs(p.x+153)<1.33 && Math.abs(p.z-185.39)<.21).toBe(false)
    expect(p.z+size.x/2).toBeLessThan(186.45)
    const vertices=mesh.geometry.attributes.position
    for(let j=0;j<vertices.count;j++){
      tip.fromBufferAttribute(vertices,j).applyMatrix4(m)
      expect(tip.z).toBeLessThan(186.38)
      expect(inside(bed[0][1], tip.x,tip.z), `outside bed at ${tip.x},${tip.z}`).toBe(true)
      expect(Math.abs(tip.x+153)<1.305 && Math.abs(tip.z-185.39)<.175).toBe(false)
    }
    if (Math.abs(p.x+153)<=2.5 && p.z>=183.8) count++
  }
  expect(count).toBeGreaterThan(50)
})

test('the Keck planting ring stays lush without burying the dedication', () => {
  const meshes = []
  const beds = data.surfaces.filter(([kind, ring]) => kind === 'Planting beds' &&
    ring.some(([x,z])=>x > -110 && x < -90 && z > -220 && z < -200))
  const run = gardenBeds({ add: mesh=>meshes.push(mesh) },
    { surfaces:beds, visits:[] }, () => 0, recorder([]), () => false)
  while (!run.next().done);
  const m = new T.Matrix4(), p = new T.Vector3()
  let count=0
  for (const mesh of meshes)
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      p.setFromMatrixPosition(m)
      if (p.x < -105 || p.x > -98 || p.z < -216 || p.z > -208) continue
      count++
      expect(Math.abs(p.x+100.38)<1.12 && p.z> -210.57 && p.z< -208.82, p.toArray().join()).toBe(false)
    }
  expect(count).toBeGreaterThan(4)
})

test('partial gardens add the Brown agaves only when their tile is present', () => {
  const strip = (draws) => draws.flatMap((mesh) => {
    if (mesh.name !== 'Garden agaves') return []
    const plants = []
    for (let i = 0; i < mesh.count; i++) {
      const offset = 16 * i + 12
      const [x, y, z] = mesh.instanceMatrix.array.subarray(offset, offset + 3)
      if (z > 413.9 && z < 415.1) plants.push([x, y, z])
    }
    return plants
  })
  const field = []
  const surfaces = data.surfaces.filter(([kind, ring]) => kind === 'Planting beds' &&
    ring.some(([x, z]) => x > -130 && x < -65 && z > 390 && z < 455))
  const run = gardenBeds({ add: mesh => field.push(mesh) }, { surfaces, visits: [] },
    () => 0, recorder([]), () => false)
  while (!run.next().done);
  const row = strip(field)
  // All 34 at grade plus exactly one elevated agave in the entrance pot.
  expect(row).toHaveLength(35)
  expect(row.filter(([, y]) => y === 0)).toHaveLength(34)
  expect(row.find(([, y]) => y !== 0)).toEqual([-81.08, 0.81, 414.83].map(Math.fround))
  expect(strip(meshes)).toHaveLength(0)
})
