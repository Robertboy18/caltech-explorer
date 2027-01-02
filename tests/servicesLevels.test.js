import { describe, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { buildingIndex, inside, move, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { studentServices } from '../src/world/athenaeum/east'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightPanels } from '../scripts/flight-panels.mjs'
import {
  crossesServices, lobby, services, servicesHeight,
} from '../src/world/athenaeum/studentServicesPlan'
import { rejected, roofSamples, steps, topSurface } from './roofSamples'
import { grid } from './terrainFixture'

const base = .41
const built = roofSamples('086')
built.top = topSurface(built)
const o = built.o
const index = buildingIndex([o])
const dry = () => false
const flying = (x, z, eye) => flightBlocked(index, dry, grid.elevation, x, z, eye)

// Record the boxes. The other builder calls draw arches, glass and bicycles.
function draw() {
  const boxes = []
  const optional = ['contacts', 'steps', 'uplight', 'fixtures']
  const b = new Proxy({}, {
    get(_, key) {
      if (key === 'box') return (x, y, z, w, h, d, color, t = 0) => boxes.push({ x, y, z, w, h, d, color, t })
      if (key === 'fine') return f => f()
      if (optional.includes(key)) return undefined
      return () => {}
    },
  })
  studentServices(b, { base }, () => base)
  return boxes
}
const boxes = draw()
function limits({ x, y, z, w, h, d, t }) {
  const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t))
  const u = (c * w + s * d) / 2, v = (s * w + c * d) / 2
  return [x - u, y - h / 2, z - v, x + u, y + h / 2, z + v]
}
const overlaps = (a, b) => [0, 1, 2].every(i => a[i] < b[i + 3] && a[i + 3] > b[i])

describe('Student Services roof levels', () => {
  test.each([
    ['north', 254, -125, 9.37],
    ['north, by the center', 264, -99, 9.37],
    ['center', 265, -93.14, 9.84],
    ['center, over the west portal', 247.2, -93.14, 9.84],
    ['south', 264, -70, 8.77],
    ['link', 249.9, -84, 8.77],
    ['north return', 261, -133.5, 9.44],
    ['south bay, east tip', 253, -51.97, 8.77],
    ['neck to the lobby', 266.36, -88.34, 8.65],
    ['north screen', 255.9, -110, 11.55],
    ['south screen', 261.25, -70, 10.9],
    ['lobby apex', 266.36, -84.9, 10.19],
    ['lobby slope', 268.36, -84.9, 10.19 - 2 * .407],
  ])('draws and reports the %s at its surveyed height', (_, x, z, height) => {
    expect(built.top(x, z)).toBeCloseTo(height, 2)
    expect(servicesHeight(x, z)).toBeCloseTo(height, 2)
    expect(roofAt(o, x, z)).toBeCloseTo(height, 2)
  })

  test('the screens are open inside, and the south bay keeps its short west end', () => {
    expect(servicesHeight(259, -105)).toBe(9.37)
    expect(servicesHeight(254, -70)).toBe(8.77)
    expect(built.top(259, -105)).toBeCloseTo(9.37, 2)
    expect(servicesHeight(250.46, -52.26)).toBeUndefined()
    expect(built.top(250.46, -52.26)).toBe(-Infinity)
    expect(o.top).toBe(11.55)
  })

  test('no gap in the roof or the flight heights over the whole outline', () => {
    const [l, t, r, d] = o.bounds
    let checked = 0
    for (let x = l + .07; x < r; x += .31)
      for (let z = t + .09; z < d; z += .37) {
        if (!inside(o.p, x, z)) continue
        const y = built.top(x, z), query = servicesHeight(x, z)
        expect(query, `no height at ${x},${z}`).toBeDefined()
        expect(y, `no roof at ${x},${z}`).toBeGreaterThan(8)
        expect(Math.abs(y - query), `${x},${z}: drawn ${y}, query ${query}`).toBeLessThan(.25)
        checked++
      }
    expect(checked).toBeGreaterThan(9000)
  }, 60000)

  test('flyers rest above the roofs and no longer two metres over them', () => {
    expect(flying(254, -125, 10.9)).toBeFalsy()
    expect(flying(254, -125, 10.7)).toBeTruthy()
    expect(flying(266.36, -84.9, 11.7)).toBeFalsy()
    expect(flying(266.36, -84.9, 11.5)).toBeTruthy()
    const ground = grid.elevation(254, -125)
    expect(settledAltitude(index, grid.elevation, { x: 254, z: -125, alt: 9 }))
      .toBeCloseTo(11.37 - ground, 2)
  })
})

describe('Student Services west door', () => {
  const frames = boxes.filter(a => a.w === 1.5 && a.color === '#37312c')
  const [entry] = boxes.filter(a => a.w === 6.64)
  const [canopy] = boxes.filter(a => a.w === 6.74)

  test('the canopy and glazing sit over the path they serve', () => {
    expect(entry.z).toBeCloseTo(-114.87, 2)
    expect(canopy.z).toBeCloseTo(-114.87, 2)
    const [l, bottom, t, r, top, d] = limits(canopy)
    expect([l, r]).toEqual([expect.closeTo(250.51, 2), expect.closeTo(252.6, 2)])
    expect([t, d]).toEqual([expect.closeTo(-118.24, 2), expect.closeTo(-111.5, 2)])
    expect([bottom, top]).toEqual([expect.closeTo(3.49, 2), expect.closeTo(3.65, 2)])
    const leaves = boxes.filter(a => a.w === 1.2 && a.h === 2.9)
    expect(leaves).toHaveLength(2)
    expect((leaves[0].z + leaves[1].z) / 2).toBeCloseTo(-116.56, 2)
    // No posts are left standing where the old canopy was.
    expect(boxes.filter(a => a.h > 3 && a.x < 252 && a.z > -120 && a.z < -105)).toEqual([])
  })

  test('the canopy blocks only its own slab', () => {
    expect(flying(251.5, -114.87, 3.09)).toBeFalsy()
    expect(flying(251.5, -114.87, 4.67)).toBeFalsy()
    expect(flying(251.3, -116.75, 3.53)).toBeTruthy()
    const ground = grid.elevation(251.3, -116.75)
    expect(settledAltitude(index, grid.elevation, { x: 251.3, z: -116.75, alt: 3.53 - ground }))
      .toBeCloseTo(5.65 - ground, 2)
    for (const bike of [false, true])
      expect(obstruction(index, dry, grid.elevation, 250.5, -116.75, undefined, bike)).toBeFalsy()
  })

  test('ten bays a tier run down the west wall, two of them taken by the door', () => {
    const west = frames.filter(a => Math.abs(a.x - 252.52) < .2 && a.z < -97.6)
    const tiers = services.rows.north.map(h => west.filter(a => Math.abs(a.y - base - h) < .01))
    expect(tiers.map(t => t.length)).toEqual([8, 10, 10])
    for (const a of west) {
      expect(overlaps(limits(a), limits(entry))).toBe(false)
      expect(overlaps(limits(a), limits(canopy))).toBe(false)
    }
  })

  test('every sash stays below its own coping', () => {
    for (const lintel of boxes.filter(a => a.w === 1.6 && a.h === .12)) {
      const roof = lintel.z < -97.3 ? 9.37 : 8.77
      expect(lintel.y + .06).toBeLessThanOrEqual(roof - .19 + .001)
    }
  })

  test.each([['west', 246.36, 1], ['east', 273.21, -1]])('leaves the %s portal doors at visitor scale', (_, x, s) => {
    const near = boxes.filter(a => Math.abs(a.x - x) < 1.4 && Math.abs(a.z + 93.14) < 1)
    const leaves = near.filter(a => a.w === 1.4 && a.h === 3.18)
    expect(leaves).toHaveLength(2)
    expect((leaves[0].z + leaves[1].z) / 2).toBeCloseTo(-93.14, 5)
    // Clear from one metre outside to the face of the handles.
    const ends = [x - s, x + s * .86].sort((a, b) => a - b)
    const path = [ends[0], base + .11, -94.54, ends[1], base + 3.25, -91.74]
    expect(boxes.filter(a => overlaps(limits(a), path))).toEqual([])
    // The glazing above the arch stops under the parapet.
    for (const a of boxes.filter(a => a.w === 3.96 && a.color === '#37312c'))
      expect(a.y + a.h / 2).toBeLessThan(9.84 - .4)
  })
})

describe('Student Services sightlines', () => {
  const ray = ([x, y, z], [X, Y, Z]) =>
    obscured(index, { x, y, z }, { x: X, y: Y, z: Z })

  test('thin screens, the lobby roof and the canopy hide what lies behind', () => {
    expect(ray([244, 11.2, -117], [270, 11.2, -117])).toBe(true)
    expect(ray([244, 10.8, -104], [278, 10.8, -104])).toBe(true)
    // East of the south screen, so that only the lobby roof is in the way.
    expect(ray([260, 10.1, -84.9], [276, 10.1, -84.9])).toBe(true)
    expect(ray([251, 3.58, -124], [251, 3.58, -106])).toBe(true)
  })

  test('the air over the screens and under the canopy stays clear', () => {
    expect(ray([244, 11.7, -117], [270, 11.7, -117])).toBe(false)
    expect(ray([251, 3.2, -124], [251, 3.2, -106])).toBe(false)
    expect(ray([260, 10.4, -84.9], [276, 10.4, -84.9])).toBe(false)
  })

  test('no densely sampled hit is missed', () => {
    let hits = 0, misses = 0
    for (let i = 0; i < 200; i++) {
      const a = i * 2.39996, b = a + 2 + (i % 7) * .4
      const from = [260 + 26 * Math.cos(a), 2 + (i % 11), -94 + 48 * Math.sin(a)]
      const to = [260 + 24 * Math.cos(b), 3 + (i % 9), -94 + 44 * Math.sin(b)]
      const [dx, dy, dz] = from.map((v, k) => to[k] - v)
      let sampled = false
      for (let s = 0; s <= 3000 && !sampled; s++) {
        const [x, y, z] = from.map((v, k) => v + (to[k] - v) * s / 3000)
        const roof = servicesHeight(x, z)
        // The canopy has open air under it.
        const under = x < 252.52 && z > -118.24 && z < -111.5 && y < 3.49
        sampled = roof !== undefined && !under && y > 2 && y < roof - .2 &&
          inside(o.p, x, z)
      }
      const hit = crossesServices({ x: from[0], y: from[1], z: from[2] }, dx, dy, dz)
      if (sampled) expect(hit).toBe(true)
      if (hit) hits++
      else misses++
    }
    expect(hits).toBeGreaterThan(10)
    expect(misses).toBeGreaterThan(10)
  })

  test('the apex is a metre above the glass walls', () => {
    expect(lobby.apex - lobby.sill).toBeGreaterThan(1.5)
  })
})

describe('Student Services thin parts', () => {
  // A flight step reaches .38 m and a screen is only .25 m thick.
  test.each([
    ['north', 254.5, 257.3, 255.9, -105, 11.8],
    ['south', 249.9, 253, 251.38, -76, 11.2],
    ['center', 260.6, 263.8, 262.2, -93.14, 12.1],
  ])('no flight step jumps the %s screen', (_, from, to, wall, z, eye) => {
    for (let offset = 0; offset < .38; offset += .01) {
      const player = { x: from + offset, z }
      move(player, to - player.x, 0, (x, at) =>
        flightBlocked(index, dry, grid.elevation, x, at, eye, player), true)
      expect(player.x, `from ${from + offset}`).toBeLessThan(wall)
    }
  })

  test('the room map holds the screens and refuses nothing the browser allows', () => {
    const buildings = ['014', '057', '086'].map(code => {
      const b = structuredClone(data.buildings.find(item => item.code === code))
      placeBuilding(b, grid.elevation)
      return b
    })
    const ground = Object.assign((x, z) => grid.elevation(x, z), { terrain: grid.elevation })
    const panels = flightPanels(buildings, ground)
    expect(panels.some(([l, r, t, d, lo, hi]) =>
      255.9 > l && 255.9 < r && -105 > t && -105 < d && hi === 11.55 && lo < 9.37)).toBe(true)
    expect(rejected(panels, flying, steps(255.5, 256.3, .03), [-105], [9.5, 13.2])).toEqual([])
    expect(rejected(panels, flying, steps(250.2, 250.8, .03), [-115], [2.8, 5])).toEqual([])
    expect(rejected(panels, flying, [251], steps(-118.6, -118, .03), [2.8, 5])).toEqual([])
  })
})
