import * as T from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { center, level, pitch, radius, spring, timber as beams, z0 } from '../src/world/hall/galleryPlan'
import { mallArcade } from '../src/world/hall/mall'
import { stepIndex } from '../src/gameplay/stairs'

const stucco = '#f5e7d1',
  ring = '#e6d5b9',
  timber = '#50311f'
const springY = level + spring,
  wall = z0 - 1.15,
  trim = z0 - 1.16
const south = new T.Vector3(0, 0, 1)
const linear = (c) => new T.Color(c).toArray().map(Math.fround)

let triangles, boxes

// Keep whole triangles inside the arcade, clear of the halls and stairs.
function arcadeTriangles(b) {
  const list = []
  for (let i = 0; i < b.count; i += 3) {
    const corners = [0, 1, 2].map((j) => new T.Vector3().fromArray(b.p, (i + j) * 3))
    if (corners.some(({ x, z }) => Math.abs(x - center) > 14.36 || Math.abs(z - z0) > 1.34))
      continue
    const xs = corners.map(({ x }) => x)
    list.push({
      corners,
      left: Math.min(...xs),
      right: Math.max(...xs),
      color: [...b.c.subarray(i * 3, i * 3 + 3)],
    })
  }
  return list
}

function cast(list, origin, direction) {
  const ray = new T.Ray(origin, direction),
    point = new T.Vector3()
  let nearest
  for (const { corners, color } of list) {
    if (!ray.intersectTriangle(...corners, false, point)) continue
    const distance = point.distanceTo(origin)
    if (!nearest || distance < nearest.distance) nearest = { distance, color, z: point.z }
  }
  return nearest
}

// Fire from the north side through one column of points on the front.
function column(x, heights) {
  const list = triangles.filter(({ left, right }) => left <= x && right >= x)
  return heights.map((y) => ({ y, hit: cast(list, new T.Vector3(x, y, 53), south) }))
}

const range = (from, to, step) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)

beforeAll(() => {
  const steps = Object.assign(stepIndex(), {
    contacts: createContacts(),
    bench() {},
    shrubs: [],
    blooms: [],
    chairs: [],
  })
  const b = new Batch(steps, [])
  const box = vi.spyOn(b, 'box')
  mallArcade(b)
  triangles = arcadeTriangles(b)
  boxes = box.mock.calls
})

describe('Beckman Mall arcade front', () => {
  it('closes everything above the arches with plain stucco and one trim colour', () => {
    const face = linear(stucco),
      band = linear(ring),
      wrong = []
    let checked = 0
    for (const across of range(-13.8, 13.8, 0.1137)) {
      const bay = Math.max(-3, Math.min(3, Math.round(across / pitch)))
      const u = across - bay * pitch
      // Start above the capitals and stop below the coping.
      for (const { y, hit } of column(center + across, range(4.21, 6.9, 0.083))) {
        const r = Math.hypot(u, y - springY)
        const onTrim = r > radius + 0.01 && r < 1.815
        if (!onTrim && r < 1.84) continue
        checked++
        const plane = onTrim ? trim : wall,
          color = onTrim ? band : face
        if (!hit || Math.abs(hit.z - plane) > 1e-3 || hit.color.some((v, i) => v !== color[i]))
          wrong.push([across, y, hit?.z, hit?.color])
      }
    }
    expect(checked).toBeGreaterThan(3000)
    expect(wrong).toEqual([])
  })

  it('leaves no slot between the arch trim and the masonry behind it', () => {
    for (let bay = -3; bay <= 3; bay++)
      for (let j = 0; j < 20; j++) {
        const a = ((j + 0.5) * Math.PI) / 20
        const origin = new T.Vector3(center + bay * pitch, springY, (wall + trim) / 2)
        const hit = cast(triangles, origin, new T.Vector3(Math.cos(a), Math.sin(a), 0))
        expect(hit?.distance).toBeGreaterThan(radius - 0.01)
        expect(hit?.distance).toBeLessThan(radius + 0.001)
      }
  })

  it('keeps the arches open from front to back', () => {
    for (let bay = -3; bay <= 3; bay++)
      for (const r of [0.6, 1.1, 1.58])
        for (const degrees of range(10, 170, 8)) {
          const a = (degrees * Math.PI) / 180,
            u = r * Math.cos(a)
          // The centre timber and the west lantern hang here.
          if (Math.abs(u) < 0.2) continue
          const [{ hit }] = column(center + bay * pitch + u, [springY + r * Math.sin(a)])
          expect(hit).toBeUndefined()
        }
  })

  it('ends in one slim coping over both walls, with the north face unmoved', () => {
    for (const across of range(-14.3, 14.3, 0.613))
      for (const { hit } of column(center + across, [7.3, 7.35, 7.4]))
        expect(hit?.z).toBeCloseTo(z0 - 1.32, 4)
    const copings = boxes.filter(([, , , w]) => w === 28.7)
    expect(copings).toHaveLength(1)
    const [x, y, z, , h, d] = copings[0]
    expect(x).toBe(center)
    expect(z).toBeCloseTo(z0 + 0.3, 6)
    expect(d).toBeCloseTo(3.24, 6)
    expect(y - h / 2).toBeCloseTo(7.28, 6)
    expect(y + h / 2).toBeCloseTo(7.41, 6)
  })

  it('keeps every timber at its height with both ends behind the stucco', () => {
    const timbers = boxes.filter(
      ([, , z, w, , , c]) => c === timber && w === 0.17 && Math.abs(z - z0 - beams.z) < 0.1,
    )
    expect(timbers).toHaveLength(27)
    for (const [i, [x, y, z, , h, d]] of timbers.entries()) {
      expect(x).toBeCloseTo(center + ((i - 13) * pitch) / 4, 6)
      expect(y - h / 2).toBeCloseTo(5.86, 6)
      expect(z - d / 2).toBeGreaterThan(wall + 0.03)
      expect(z + d / 2).toBeLessThan(z0 + 1.75 - 0.03)
    }
  })
})
