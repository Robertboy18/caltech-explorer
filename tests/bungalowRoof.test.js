import { beforeAll, describe, test, expect } from 'vitest'
import * as T from 'three'
import data from '../public/data/campus.json'
import { Batch, structure } from '../src/engine/build'
import { placeBuilding } from '../src/world/kit/foundations'
import { inside } from '../src/gameplay/geo'
import { roofDetails } from '../src/world/kit/roofDetails'
import { grid } from './terrainFixture'

const source = data.buildings.filter(
  b => /^139/.test(b.code ?? '') || /bungalow court/i.test(b.name ?? ''),
)

// Cast down onto the triangles the campus would draw, every 20 cm of each roof.
function survey(building) {
  const o = { ...building }
  placeBuilding(o, grid.elevation)
  const b = new Batch()
  structure(b, o, grid.elevation, new Batch(), new T.Scene())
  roofDetails(b, o)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(b.p.slice(0, b.count * 3), 3))
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  const [l, t, r, d] = o.bounds
  const hits = []
  for (let x = l + 0.1; x < r; x += 0.2)
    for (let z = t + 0.1; z < d; z += 0.2) {
      if (!inside(o.p, x, z) || o.holes.some(h => inside(h, x, z))) continue
      ray.set(new T.Vector3(x, o.base + 30, z), down)
      const [hit] = ray.intersectObject(mesh)
      if (!hit) {
        hits.push({ height: 0, pale: 0 })
        continue
      }
      // Batch colours are linear RGB.
      const [R, G, B] = b.c.slice(hit.face.a * 3, hit.face.a * 3 + 3)
      hits.push({ height: hit.point.y - o.base, pale: 0.2126 * R + 0.7152 * G + 0.0722 * B })
    }
  // Flight uses the footprint. Trim must clear a path 5 cm outside it.
  let clear = true
  for (const [i, [x, z]] of o.p.entries()) {
    const [X, Z] = o.p[(i + 1) % o.p.length]
    const length = Math.hypot(X - x, Z - z)
    for (const u of [.1, .5, .9]) {
      const a = x + u * (X - x) - .05 * (Z - z) / length
      const c = z + u * (Z - z) + .05 * (X - x) / length
      if (inside(o.p,a,c)) throw new Error('Expected an exterior probe')
      ray.set(new T.Vector3(a, o.base + 30, c), down)
      const hit = ray.intersectObject(mesh)[0]
      if (hit?.point.y > o.base + o.h - .16) clear = false
    }
  }
  const heights = hits.map(h => h.height).sort((a, c) => a - c)
  return {
    clear,
    z: (t + d) / 2,
    low: heights[0],
    median: heights[Math.floor(heights.length / 2)],
    peak: heights.at(-1),
    paleShare: hits.filter(h => h.pale > 0.3).length / hits.length,
  }
}

describe('139 Bungalow Court roofs', () => {
  let roofs
  beforeAll(() => {
    roofs = source.map(survey)
  }, 30000)

  test('seven units are mapped', () => {
    expect(source).toHaveLength(7)
  })

  test('every roof is level, with only a minimal rim and no plant', () => {
    for (const { low, median, peak } of roofs) {
      expect(peak - median).toBeLessThan(0.15)
      expect(median - low).toBeLessThan(0.15)
    }
  })

  test('the trim fits within the flight envelope', () => {
    for (const roof of roofs) expect(roof.clear).toBe(true)
  })

  test('the membranes are pale', () => {
    for (const { paleShare } of roofs) expect(paleShare).toBeGreaterThan(0.95)
  })

  test('one northern block stands above six low units', () => {
    const [tall, ...low] = [...roofs].sort((a, b) => b.median - a.median)
    expect(tall.median).toBeGreaterThan(6.25)
    expect(tall.median).toBeLessThan(6.75)
    expect(low).toHaveLength(6)
    for (const { median } of low) {
      expect(median).toBeGreaterThan(3.65)
      expect(median).toBeLessThan(4.1)
    }
    // North is negative z.
    expect(tall.z).toBeLessThan(low.reduce((sum, roof) => sum + roof.z, 0) / low.length)
  })
})

test('the flat outbuildings on Del Mar and Wilson stop the camera at their own coping',()=>{
  for(const [code,y] of [['377',8.27],['434',6.84]]) {
    const item=data.buildings.find(b=>b.code===code && b.p.every(([x])=>code!=='434' || x< -290))
    const o=structuredClone(item)
    placeBuilding(o,grid.elevation)
    const {median,peak,low,clear}=survey(item)
    expect(clear).toBe(true)
    expect(o.base+median).toBeCloseTo(y,1)
    expect(peak-low).toBeLessThan(.15)
    expect(o.top-o.base-peak).toBeGreaterThanOrEqual(-.001)
    expect(o.top-o.base-peak).toBeLessThan(.02)
  }
})
