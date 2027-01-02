import { describe, expect, it } from 'vitest'
import campus from '../public/data/campus.json'
import {
  archSpring, canopyHeight, flare, highDeck, noyesContact, noyesHeight, noyesWorks, servicePeak,
} from '../src/world/chemistry/noyesLevels'
import { canopyHeight as sharedCanopy, noyesNorth } from '../src/world/chemistry/noyesNorth'
import { noyes } from '../src/world/chemistry/chemistry'
import { equipment } from '../src/world/kit/roofs'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { grid } from './terrainFixture'
import { roofSamples } from './roofSamples'
import { batchTop } from './drawnRoof'

const lab = structuredClone(campus.buildings.find(o => o.code === '072'))
placeBuilding(lab, grid.elevation)
const at = buildingIndex([lab])
const base = lab.base
const covered = [[-127, -105], [-121.68, -80], [-127, -112]]
const dry = () => false
const blocked = (x, z, eye) => Boolean(flightBlocked(at, dry, grid.elevation, x, z, eye))
const settled = (x, z, eye) => {
  const ground = grid.elevation(x, z)
  return ground + settledAltitude(at, grid.elevation, { x, z, alt: eye - ground })
}

// Record boxes as limits. Other builder calls don't affect these levels.
function recorder() {
  const boxes = []
  const box = (x, y, z, w, h, d) => boxes.push({
    left: x - w / 2, right: x + w / 2, bottom: y - h / 2, top: y + h / 2,
    north: z - d / 2, south: z + d / 2,
  })
  const b = new Proxy({}, {
    get: (_, key) => key === 'box' ? box : key === 'steps' ? { flight() {} } : () => {},
  })
  return { b, boxes }
}
const over = ({ left, right, north, south }, x, z) =>
  x > left && x < right && z > north && z < south
const topAt = (boxes, x, z) =>
  Math.max(...boxes.filter(v => over(v, x, z)).map(v => v.top))
function pavilionBoxes() {
  const { b, boxes } = recorder()
  const none = () => {}
  noyesNorth(b, lab, 27, 5, none, none, none, grid.elevation)
  return boxes
}

it('raises the tall block to the surveyed deck over the same base', () => {
  expect(base).toBeCloseTo(4.184, 2)
  expect(base + lab.h).toBeCloseTo(highDeck)
  expect(lab.top).toBe(servicePeak)
  expect(servicePeak).toBe(22.48)
})

describe('Noyes low roof', () => {
  it('matches the drawn slab over the canopy, portico and wing', () => {
    const boxes = pavilionBoxes()
    for (const [x, z] of covered) {
      const slab = boxes.find(v => over(v, x, z) && v.right - v.left > 20 && v.south - v.north > 10)
      expect(slab.bottom).toBeCloseTo(base + 4.21, 6)
      expect(slab.top).toBeCloseTo(base + 4.65, 6)
      expect(roofAt(lab, x, z)).toBeCloseTo(slab.top, 6)
      expect(noyesContact(base, x, z, slab.bottom + .01, slab.top - .01)).toBeCloseTo(slab.top, 6)
    }
  })

  it('is solid only between the underside and the top', () => {
    for (const [x, z] of [[-127, -105], [-127, -112]]) {
      expect(noyesContact(base, x, z, 4.5, base + 4.2)).toBeUndefined()
      expect(noyesContact(base, x, z, 4.5, base + 4.22)).toBeCloseTo(base + 4.65, 6)
      expect(noyesContact(base, x, z, base + 4.64, base + 6)).toBeCloseTo(base + 4.65, 6)
      expect(noyesContact(base, x, z, base + 4.66, base + 12)).toBeUndefined()
    }
    expect(sharedCanopy).toBe(canopyHeight)
    expect(canopyHeight(-138.7, -83)).toBe(4.65)
    expect(canopyHeight(-138.7, -95)).toBeUndefined()
  })

  it('stops a flight at every post, column, beam and light that is drawn', () => {
    const fittings = pavilionBoxes().filter(v => v.top > base + 3.9 && v.top < base + 4.72 &&
      v.right - v.left < 7 && v.south - v.north < 13)
    expect(fittings.length).toBeGreaterThan(60)
    for (const v of fittings)
      expect(noyesContact(base, (v.left + v.right) / 2, (v.north + v.south) / 2,
        v.bottom + .005, v.bottom + .01), `${v.left},${v.north}`).toBeCloseTo(base + 4.65, 6)
  })

  it('lets a flight pass beneath the canopy and restores one from inside it', () => {
    expect(blocked(-121.68, -80, 10)).toBe(false)
    expect(blocked(-121.68, -80, 10.31)).toBe(false)
    // Under the slab but inside a cross beam.
    expect(blocked(-121.68, -77.55, 7.96)).toBe(true)
    for (const [x, z, eye] of [[-123, -79.5, 7.55], [-137.53, -112.47, 7.8], [-127, -105, 8.7]]) {
      expect(blocked(x, z, eye), `${x},${z}`).toBe(true)
      expect(settled(x, z, eye)).toBeCloseTo(base + 6.65, 3)
    }
  })

  it('keeps the walking approach and its posts as before', () => {
    const walk = (x, z) => Boolean(obstruction(at, dry, grid.elevation, x, z))
    expect(walk(-121.68, -80)).toBe(false)
    expect(walk(-123, -79.5)).toBe(true)
  })
})

describe('Noyes high roof', () => {
  const levels = [
    [-144, -80, 21.51], [-148, -84, 22.48], [-140, -47, 20.92],
    [-159.8, -80, 19.64], [-142, -113.3, 20.22], [-138.2, -110, 20.25],
  ]

  it('draws each service block and rim at its flight height', () => {
    const { b, boxes } = recorder()
    noyesWorks(b, base)
    for (const [x, z, top] of levels) {
      expect(topAt(boxes, x, z), `${x},${z}`).toBeCloseTo(top, 6)
      expect(roofAt(lab, x, z)).toBeCloseTo(top, 6)
      expect(blocked(x, z, top + .9)).toBe(true)
      expect(blocked(x, z, top + 1.5)).toBe(false)
    }
    expect(settled(-148, -84, 22.4)).toBeCloseTo(24.48, 3)
    expect(roofAt(lab, -148, -65)).toBe(highDeck)
    expect(roofAt(lab, -140.5, -109)).toBe(highDeck)
  })

  it('no longer stands the generic fan rack on the roof', () => {
    const parts = []
    equipment({ box: (...a) => parts.push(a), quad() {}, cyl: (...a) => parts.push(['cyl', ...a]) }, lab)
    expect(parts.filter(a => a[0] === 'cyl')).toEqual([])
    expect(Math.min(...parts.map(([, y, , , h]) => y - h / 2))).toBeCloseTo(highDeck)
  })

  it('flares the crown out over the court and leaves the air beneath it open', () => {
    expect(flare.top - highDeck).toBeCloseTo(flare.east - flare.west)
    expect(roofAt(lab, -138.7, -88)).toBeCloseTo(18.97, 2)
    expect(blocked(-138.7, -88, 8.7)).toBe(true)
    expect(settled(-138.7, -88, 8.7)).toBeCloseTo(10.834, 2)
    expect(blocked(-138.7, -88, 11)).toBe(false)
    for (const eye of [18.8, 19.1]) expect(blocked(-138.7, -88, eye)).toBe(true)
    // South of the canopy nothing reaches the ground.
    expect(blocked(-138.6, -60, grid.elevation(-138.6, -60) + 1.5)).toBe(false)
    expect(blocked(-138.6, -60, 12)).toBe(false)
    expect(blocked(-138.6, -60, 18)).toBe(true)
    expect(blocked(-138.6, -60, 20.6)).toBe(false)
  })

  it('splits a low view at the crown and the canopy', () => {
    const through = (y, z) => obscured(at, { x: -120, y, z }, { x: -175, y, z })
    expect(through(17, -60)).toBe(true)
    expect(through(25, -60)).toBe(false)
    // From a target in the open portico, up through the slab.
    expect(obscured(at, { x: -122, y: 4, z: -72 }, { x: -122, y: 14, z: -89.5 })).toBe(true)
  })

  it('keeps the room server no stricter than the browser', () => {
    const buildings = structuredClone(campus.buildings.filter(o => ['014', '057', '072'].includes(o.code)))
    for (const o of buildings) placeBuilding(o, grid.elevation)
    const panels = flightPanels(buildings, grid.elevation).filter(([l, r, t, d, bottom]) =>
      l >= -140 && r <= -113.9 && t >= -114 && d <= -45 && bottom > base)
    expect(panels).toHaveLength(3)
    for (const [l, r, t, d, bottom, top] of panels)
      for (const x of [l + .01, (l + r) / 2, r - .01])
        for (const z of [t + .01, (t + d) / 2, d - .01])
          for (const eye of [bottom - .2, (bottom + top) / 2, top + .9])
            expect(blocked(x, z, eye), `${x},${z},${eye}`).toBe(true)
  })
})

describe('Noyes tall walls', () => {
  function edge(i) {
    const [x, z] = lab.p[i], [X, Z] = lab.p[(i + 1) % lab.p.length]
    const len = Math.hypot(X - x, Z - z), a = (X - x) / len, c = (Z - z) / len
    const planes = [], boxes = [], quads = []
    const pos = (u, v, s) => [x + u * a - c * s, base + v, z + u * c + a * s]
    noyes({ quad: (...q) => quads.push(q), box() {}, tread() {}, steps: { flight() {} } }, lab, i, len,
      (...p) => planes.push(p), (...q) => boxes.push(q), pos, grid.elevation)
    return { len, planes, boxes, quads }
  }

  it('lifts the thirteen arches to just under the flared crown', () => {
    const { len, planes, boxes, quads } = edge(9)
    const radius = len / 13 * .36
    const windows = planes.filter(p => p[5] === '#182c50')
    expect(windows).toHaveLength(13)
    for (const [, v, , h] of windows) expect(v + h).toBeCloseTo(archSpring)
    expect(base + archSpring + radius).toBeGreaterThan(flare.lip - 2.6)
    expect(base + archSpring + radius).toBeLessThan(flare.lip)
    // Piers stop at the springing, where the scallops begin.
    const piers = boxes.filter(q => q[3] > 5 && q[2] > .5)
    expect(piers).toHaveLength(13)
    for (const [, v, , h] of piers) expect(v + h / 2).toBeCloseTo(archSpring)
    const points = quads.flatMap(q => q.slice(0, 4))
    expect(Math.max(...points.map(p => p[1]))).toBeCloseTo(flare.top)
    expect(Math.max(...points.map(p => p[0]))).toBeCloseTo(flare.east)
  })

  it('closes both ends of the crown with faces that all look outward', () => {
    const { len, quads } = edge(9)
    const [x0, z0] = lab.p[9], [x1, z1] = lab.p[10]
    const a = (x1 - x0) / len, c = (z1 - z0) / len
    for (const [u, sign] of [[0, -1], [len, 1]]) {
      const onEnd = ([x, , z]) => Math.abs((x - x0) * a + (z - z0) * c - u) < 1e-6
      const faces = quads.flatMap(([A, B, C, D]) => [[A, B, C], [A, C, D]]).filter(t => t.every(onEnd))
      expect(faces.length).toBeGreaterThan(6)
      for (const [p, q, r] of faces) {
        const e = q.map((v, i) => v - p[i]), f = r.map((v, i) => v - p[i])
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
        // Degenerate halves of three-cornered faces have no direction.
        if (Math.hypot(...n) > 1e-6) expect((n[0] * a + n[2] * c) * sign).toBeGreaterThan(0)
      }
    }
  })

  it('keeps the glazed slots at their former head with stone above', () => {
    for (const [i, colour] of [[2, '#243440'], [38, '#1e2428']]) {
      const { planes } = edge(i)
      const [glazed] = planes.filter(p => p[5] === colour)
      expect(glazed[1] + glazed[3]).toBeCloseTo(11.55)
      expect(planes.some(([, v, , h]) => Math.abs(v - 11.55) < 1e-9 && Math.abs(v + h - lab.h) < 1e-9))
        .toBe(true)
    }
  })
})

it('draws no surface above the height that flight and rain use', () => {
  const { wall, glass, extras } = roofSamples('072')
  const top = batchTop(wall, glass, extras)
  const high = [], far = []
  for (let x = -159.9; x < -114; x += .83)
    for (let z = -113.2; z < -46; z += .79) {
      const drawn = top(x, z)
      if (drawn === -Infinity) continue
      const roof = roofAt(lab, x, z)
      if (drawn > roof + .06) high.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
      // On the tall deck nothing should hang far above what is drawn.
      if (x < -139.7 && z > -112.4 && z < -46.2 && inside(lab.p, x, z) && roof - drawn > .06)
        far.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
    }
  expect(high.slice(0, 8)).toEqual([])
  expect(far.slice(0, 8)).toEqual([])
  expect(noyesHeight(base, -148, -65)).toBe(highDeck)
}, 30000)
