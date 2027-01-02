import * as T from 'three'
import { expect, test } from 'vitest'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { galleryOutline, institutePeak, pinHeight } from '../src/world/beckman/instituteRoof'
import { housings, instituteWells, roofCuts, roofWells, wellDeck } from '../src/world/beckman/instituteWells'
import { equipment } from '../src/world/kit/roofs'
import campus from '../public/data/campus.json'
import landmarks from '../public/data/landmarks.json'
import { grid } from './terrainFixture'
import { roofSamples } from './roofSamples'
import { batchTop } from './drawnRoof'

const institute = structuredClone(campus.buildings.find((b) => b.code === '074'))
placeBuilding(institute, grid.elevation)
const at = buildingIndex([institute])
const deck = institute.base + institute.h
const area = (ring) =>
  Math.abs(
    ring.reduce((sum, [x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length]
      return sum + x * Z - X * z
    }, 0) / 2,
  )
const normal = ([a, b, c]) =>
  new T.Vector3(...b)
    .sub(new T.Vector3(...a))
    .cross(new T.Vector3(...c).sub(new T.Vector3(...a)))
    .normalize()

function drawWells() {
  const vertices = [],
    quads = []
  roofWells(
    { vertex: (x, y, z) => vertices.push([x, y, z]), quad: (...args) => quads.push(args.slice(0, 4)) },
    deck,
    '#d3cfc0',
  )
  const floor = []
  for (let i = 0; i < vertices.length; i += 3) floor.push(vertices.slice(i, i + 3))
  return { floor, quads }
}

test('both eight-cornered wells follow the surveyed stepped boundary', () => {
  expect(instituteWells.map((ring) => ring.length)).toEqual([8, 8])
  for (const side of [-1, 1])
    for (let u = -27; u < 27; u += 0.53)
      for (let v = 14.1; v < 36; v += 0.47) {
        const U = Math.abs(u)
        const expected = U <= 24.8 && v <= 34.1 && (v >= 21.72 || (v >= 15.5 && v - U >= 9.3))
        const x = -131 + u,
          z = -166.11 + side * v
        expect(instituteWells.some((ring) => inside(ring, x, z))).toBe(expected)
      }
})

test('the wells stay inside the surviving roof, clear of the courtyard', () => {
  const edge = galleryOutline(institute.p)
  for (const ring of instituteWells) {
    ring.forEach(([x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length]
      for (let t = 0; t < 1; t += 0.02) {
        const a = x + (X - x) * t,
          c = z + (Z - z) * t
        expect(inside(edge, a, c)).toBe(true)
        expect(institute.holes.some((hole) => inside(hole, a, c))).toBe(false)
      }
    })
    for (const [x, z] of institute.holes.flat()) expect(inside(ring, x, z)).toBe(false)
  }
})

test('only the roof triangulation is cut and the courtyard rings are left alone', () => {
  const before = structuredClone(institute.holes)
  const edge = galleryOutline(institute.p),
    cuts = roofCuts(institute.holes)
  const points = [edge, ...cuts].flat()
  const vectors = (ring) => ring.map((v) => new T.Vector2(...v))
  const covered = T.ShapeUtils.triangulateShape(vectors(edge), cuts.map(vectors)).reduce(
    (sum, tri) => sum + area(tri.map((i) => points[i])),
    0,
  )
  const removed = cuts.reduce((sum, ring) => sum + area(ring), 0)
  expect(covered).toBeCloseTo(area(edge) - removed, 3)
  expect(cuts).toHaveLength(before.length + 2)
  expect(institute.holes).toEqual(before)
})

test('each well has a flat upward floor and eight inward returns up to the roof', () => {
  const { floor, quads } = drawWells()
  const total = instituteWells.reduce((sum, ring) => sum + area(ring), 0)
  expect(floor.reduce((sum, tri) => sum + area(tri.map(([x, , z]) => [x, z])), 0)).toBeCloseTo(total, 6)
  for (const tri of floor) {
    expect(tri.every((p) => p[1] === wellDeck)).toBe(true)
    expect(normal(tri).y).toBeCloseTo(1)
  }
  expect(quads).toHaveLength(16)
  for (const quad of quads) {
    expect(quad.map((p) => p[1])).toEqual([wellDeck, wellDeck, deck, deck])
    const n = normal(quad)
    const x = (quad[0][0] + quad[1][0]) / 2,
      z = (quad[0][2] + quad[1][2]) / 2
    expect(instituteWells.some((r) => inside(r, x + n.x * 0.01, z + n.z * 0.01))).toBe(true)
    expect(instituteWells.some((r) => inside(r, x - n.x * 0.01, z - n.z * 0.01))).toBe(false)
  }
  for (const [x, z] of instituteWells.flat())
    expect(quads.filter((q) => q.slice(0, 2).some((p) => p[0] === x && p[2] === z))).toHaveLength(2)
})

test('a flight can descend to the bare membrane in either well', () => {
  expect(wellDeck).toBe(15.2)
  for (const z of [-197, -136, -183]) {
    expect(roofAt(institute, -131, z)).toBe(wellDeck)
    expect(at(-131, z, wellDeck - 0.1)).toBe(institute)
    expect(at(-131, z, wellDeck + 0.46)).toBeFalsy()
  }
})

test('three separate housings stand on each deck and stop a flight at their lids', () => {
  for (const ring of instituteWells) {
    const row = housings.filter(({ x, z }) => inside(ring, x, z)).sort((a, b) => a.x - b.x)
    expect(row).toHaveLength(3)
    row.forEach(({ x, z, w, d, top }, i) => {
      expect(top).toBeGreaterThanOrEqual(16.4)
      expect(top).toBeLessThanOrEqual(17.05)
      for (const u of [-1, 1])
        for (const v of [-1, 1]) expect(inside(ring, x + (u * w) / 2, z + (v * d) / 2)).toBe(true)
      expect(roofAt(institute, x, z)).toBe(top)
      expect(at(x, z, top - 0.05)).toBe(institute)
      expect(at(x, z, top + 0.46)).toBeFalsy()
      if (!i) return
      const last = row[i - 1],
        left = last.x + last.w / 2,
        right = x - w / 2
      expect(right - left).toBeGreaterThan(2)
      expect(roofAt(institute, (left + right) / 2, z)).toBe(wellDeck)
    })
  }
})

test('the drawn plant is only the housings, within their contact boxes', () => {
  const boxes = []
  // There is no cylinder method: a fan here would throw.
  equipment({ box: (...args) => boxes.push(args) }, institute)
  for (const { x, z, w, d, top } of housings) {
    const parts = boxes.filter((b) => b[0] === x && b[2] === z)
    expect(Math.max(...parts.map((b) => b[1] + b[4] / 2))).toBeCloseTo(top)
    expect(Math.min(...parts.map((b) => b[1] - b[4] / 2))).toBeLessThan(wellDeck)
    expect(Math.max(...parts.map((b) => b[3]))).toBe(w)
    expect(Math.max(...parts.map((b) => b[5]))).toBe(d)
  }
  expect(boxes).toHaveLength(housings.length * 2)
})

test('the wells do not lower the gallery roofs, their ends or the outer walls', () => {
  const flat = deck + 1.06
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const height = (U, V) => roofAt(institute, -131 + side * U, -166.11 + end * V)
      expect(height(19.155, 0)).toBeCloseTo(22.55)
      expect(height(19.155, 21.4)).toBeCloseTo(22.125)
      // The narrow deck strip between a gable and the well.
      expect(height(19.155, 21.6)).toBeCloseTo(flat)
      expect(height(12.8, 21.4)).toBeCloseTo(flat)
      expect(height(19.155, 21.8)).toBe(wellDeck)
      // Outer wall heads on the long elevations and the two ends.
      expect(height(25.2, 30)).toBeCloseTo(flat)
      expect(height(19, 34.5)).toBeCloseTo(flat)
      expect(at(-131 + side * 19.155, -166.11 + end * 21.8, 20)).toBeFalsy()
    }
})

const blocked = (x, z, eye) => Boolean(flightBlocked(at, () => false, grid.elevation, x, z, eye))
const settled = (x, z, eye) => {
  const ground = grid.elevation(x, z)
  return ground + settledAltitude(at, grid.elevation, { x, z, alt: eye - ground })
}
const edgeDistance = (ring, x, z) => Math.min(...ring.map(([a, c], i) => {
  const [A, C] = ring[(i + 1) % ring.length], u = A - a, v = C - c
  const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v)))
  return Math.hypot(x - a - t * u, z - c - t * v)
}))

test('a flight cannot settle against a well wall or a housing side', () => {
  // Four centimetres inside the south end wall.
  expect(blocked(-131, -132.05, 17.2)).toBe(true)
  expect(settled(-131, -132.05, 17.2)).toBeCloseTo(deck + 1.06 + 2, 3)
  expect(blocked(-131, -132.16, 17.2)).toBe(false)
  // Seven centimetres west of the middle north housing.
  expect(blocked(-132.57, -192, 16.9)).toBe(true)
  expect(settled(-132.57, -192, 16.9)).toBeCloseTo(18.45, 3)
  expect(blocked(-132.72, -192, 16.9)).toBe(false)
  // The middle of each deck stays open.
  expect(blocked(-131, -183, 17.2)).toBe(false)
  expect(blocked(-131, -136, 17.2)).toBe(false)
})

test('a flyer rests two metres above the deck rather than the old flat top', () => {
  for (const [x, z] of [[-131, -197], [-131, -183], [-131, -136]]) {
    expect(blocked(x, z, wellDeck + 2)).toBe(false)
    expect(settled(x, z, wellDeck + 1)).toBeCloseTo(wellDeck + 2, 3)
  }
})

test('a housing hides what is behind it from a low view', () => {
  const camera = { x: -120, y: 16.8, z: -194.6 }
  expect(obscured(at, camera, { x: -131, y: 29.5, z: -166 })).toBe(true)
  expect(obscured(at, camera, { x: -131, y: 60, z: -166 })).toBe(false)
})

test('the flying label stands above the tiles that hid it', () => {
  const pin = landmarks.find(l => l.name === 'Beckman Institute')
  expect(pinHeight(pin, grid.elevation, false)).toBeCloseTo(grid.elevation(pin.x, pin.z) + pin.h)
  expect(pinHeight(pin, grid.elevation, true)).toBeCloseTo(institutePeak + .75)
  expect(pinHeight({ ...pin, name: 'Millikan' }, grid.elevation, true))
    .toBeCloseTo(grid.elevation(pin.x, pin.z) + pin.h)
  const target = { x: pin.x, z: pin.z, y: pinHeight(pin, grid.elevation, true) }
  for (const y of [25, 40, 60])
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8
      const camera = { x: pin.x + 60 * Math.cos(a), y, z: pin.z + 60 * Math.sin(a) }
      expect(obscured(at, camera, target), `${i} ${y}`).toBe(false)
    }
})

test('the built roof shows the decks where flight allows them, with nothing spanning them', () => {
  const { wall, glass, extras } = roofSamples('074')
  const top = batchTop(wall, glass, extras)
  const high = [], low = []
  for (let x = -156.1; x < -105.6; x += 0.93)
    for (let z = -200.6; z < -131.4; z += 0.89) {
      const inWell = instituteWells.find(ring => inside(ring, x, z))
      const roof = roofAt(institute, x, z), drawn = top(x, z)
      // The tiles, gallery soffits and court keep their own checks.
      if (inWell) {
        const nearUnit = housings.some(h => Math.abs(Math.abs(x - h.x) - h.w / 2) < .1 ||
          Math.abs(Math.abs(z - h.z) - h.d / 2) < .1)
        if (edgeDistance(inWell, x, z) > .15 && !nearUnit && Math.abs(drawn - roof) > .1)
          high.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
      } else if (inside(institute.p, x, z) && drawn > roof + .25)
        low.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
    }
  expect(high.slice(0, 8)).toEqual([])
  expect(low.slice(0, 8)).toEqual([])
})
