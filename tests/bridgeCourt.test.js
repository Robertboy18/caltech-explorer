import { expect, test, vi } from 'vitest'
import { Scene } from 'three'
import { obstruction } from '../src/gameplay/navigation'
import data from '../public/data/campus.json'
import { grid, steps, treads, walk } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { entranceLetters } from '../src/world/grounds/entranceLetters'

function placed(code) {
  const o = structuredClone(data.buildings.find((b) => b.code === code))
  placeBuilding(o, grid.elevation)
  return o
}
const east = placed('033E'),
  linde = placed('037')
const index = buildingIndex([east, linde])

test('Facilities 85 passes both heads without removing either side rail', () => {
  const [west, east] = data.paths[85][0]
  for (const [x, z] of [west, east]) {
    for (const side of [-1, 1]) expect(steps.blocked(x + 1.035 * side, z + 1.4, 0.22)).toBe(true)
  }
  for (let x = west[0]; x <= east[0]; x += 0.03) expect(steps.blocked(x, 146.4, 0.55)).toBe(false)
})

test('the short Linde west stairs lead from the path to the door', () => {
  expect(walk(-19.68, 146.16)).toBeLessThan(0.1)
  expect(walk(-19.34, 146.16)).toBeCloseTo(0.15, 4)
  expect(walk(-18.82, 146.16)).toBeCloseTo(0.31, 4)
  expect(walk(-19.34, 144.67)).toBeLessThan(0.1)
})

test('the lower Linde porch covers its notch and ends below the main roof', () => {
  for (const z of [143.3, 145, 146.16, 149.13]) {
    expect(index(-18.55, z, 4.3)?.code).toBe('037')
    expect(index(-18.55, z, 6.7)).toBeFalsy()
    expect(roofAt(linde, -18.55, z)).toBeCloseTo(6.1)
    expect(index(-16.8, z, 9)?.code).toBe('037')
  }
  expect(index(-18.86, 146.16, 2)).toBeFalsy()
})

test('East Bridge tower adds height to the portal only, including flight recovery', () => {
  expect(east.top).toBeGreaterThanOrEqual(15.79)
  for (const x of [-51.2, -49, -45.8])
    for (const z of [143.3, 146, 149.19]) {
      expect(index(x, z, 15.71)?.code).toBe('033E')
      expect(roofAt(east, x, z)).toBeCloseTo(15.79)
      const alt = settledAltitude(index, () => 0, { x, z, alt: 15.71 })
      expect(alt).toBeCloseTo(17.79)
      expect(index(x, z, 16.35)).toBeFalsy()
    }
  expect(roofAt(east, -53, 146)).toBeLessThan(15.4)
  expect(roofAt(east, -49, 149.45)).toBeLessThan(15.4)
})

test('the three lines face west above the Linde pair, on the shared sign sheet', () => {
  const scene = new Scene(),
    labels = []
  const ctx = {
    fillText(line) {
      labels.push(line)
    },
  }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(scene, [linde], grid.elevation)
  } finally {
    vi.unstubAllGlobals()
  }
  expect(labels).toEqual(
    expect.arrayContaining(['RONALD AND MAXINE LINDE', 'HALL OF MATHEMATICS', 'AND PHYSICS']),
  )
  const p = scene.children[0].geometry.getAttribute('position')
  const here = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]).filter(
    ([x, y, z]) => x < -18.75 && x > -18.81 && y > 3.7 && y < 4.95 && z > 144.8 && z < 147.52,
  )
  expect(here).toHaveLength(4)
  expect(here[1][2]).toBeGreaterThan(here[0][2])
  // The same three lines appear on the smaller bronze plaque beside the
  // north pair. Face the gallery, just in front of the plate.
  expect(labels.filter((line) => line === 'AND PHYSICS')).toHaveLength(2)
  const plaque = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]).filter(
    ([x, , z]) => x < -1 && x > -1.75 && z > 127.13 && z < 127.16,
  )
  expect(plaque).toHaveLength(4)
  expect(plaque[1][0]).toBeLessThan(plaque[0][0])
})

test('a person can step onto both courses and stops short of the closed door', () => {
  const blocked = (x) => obstruction(index, () => false, walk, x, 146.16, undefined, false)
  for (const x of [-19.58, -19.34, -19.14, -19.07, -18.96]) expect(blocked(x)).toBeFalsy()
  expect(blocked(-18.82)).toBeTruthy()
})
test('flight stops at the pilasters, face and coping even outside the ground polygon', () => {
  for (const [x, z] of [
    [-17.05, 140.2],
    [-17.2, 143.6],
    [-17.23, 148.84],
  ]) {
    expect(index(x, z, 10)?.code).toBe('037')
    expect(roofAt(linde, x, z)).toBeGreaterThan(12.5)
  }
  expect(index(-45.69, 146.13, 15.74)?.code).toBe('033E')
  expect(index(-45.69, 146.13, 10)).toBeFalsy()
  expect(index(-18.74, 146.16, 6)?.code).toBe('037')
})

test('the East Bridge sashes stop a camera but leave the flush wall beside them clear', () => {
  for (const y of [5.06, 9.6]) {
    expect(index(-45.73, 146.22, y)?.code).toBe('033E')
    expect(index(-45.73, 147.64, y)).toBeFalsy()
    expect(index(-45.69, 146.22, y)).toBeFalsy()
    expect(index.roofContact(-45.73, 147.64, y-.1, y+.1)).toBeUndefined()
    expect(index.roofContact(-45.69, 146.22, y-.1, y+.1)).toBeUndefined()
  }
})

test('a saved flight between the projecting sashes keeps its safe height', () => {
  const x=-45.73, z=146.22, alt=7.8
  expect(index.roofContact(x,z,alt-1,alt+.37)).toBeUndefined()
  expect(settledAltitude(index, () => 0, {x,z,alt})).toBe(alt)
})

test('the five Bridge rises and the upper landing cover the whole slope', () => {
  const stairs = treads.filter(([x, , z]) => Math.abs(x + 44.1) < 0.01 && z >= 146.4 && z <= 150.22)
  expect(stairs).toHaveLength(6)
  const tops = stairs.map(([, y, , , h]) => y + h / 2)
  for (let i = 1; i < 5; i++) expect(tops[i] - tops[i - 1]).toBeGreaterThan(0.12)
  expect(tops[5] - tops[4]).toBeLessThan(0.06)
  for (const [x, y, z, w, h, d] of stairs) {
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.5, 0, 0.5])
        expect(y + h / 2 - grid.elevation(x + u * d, z + v * w)).toBeGreaterThan(0.009)
  }
  let prev = walk(-44.1, 150.32)
  for (let z = 150.31; z >= 146.4; z -= 0.01) {
    const y = walk(-44.1, z)
    expect(Math.abs(y - prev)).toBeLessThan(0.18)
    prev = y
  }
})

test.each([
  [-45.632, 13.46, 146.22],
  [-45.73, 9.6, 146.22],
  [-45.73, 5.1, 146.22],
  [-45.73, 8.9, 147.24],
  [-45.68, 9.13, 143.42],
  [-18.76, 3.6, 143.35],
  [-18.83, 5.39, 149.03],
  [-45.54, 4.21, 146.22],
  [-45.22, 2.64, 144.02],
  [-18.99, 3.99, 144.41],
  [-18.75, 5.8, 146.16],
  [-19, 4.98, 147.91],
])('a restored flight clears projecting stone and lanterns at %f %f %f', (x, y, z) => {
  const up = settledAltitude(index, () => 0, { x, z, alt: y })
  expect(up).toBeGreaterThanOrEqual(y + 2)
  expect(settledAltitude(index, () => 0, { x, z, alt: up })).toBe(up)
  expect(index.roofContact(x, z, y - 0.1, y + 0.04)).toBeDefined()
  expect(index.roofContact(x, z, up - 2, up + 0.37)).toBeUndefined()
})

test('low flight under both lanterns stays below the ironwork', () => {
  for (const [x, z] of [
    [-45.22, 144.02],
    [-18.99, 144.41],
  ])
    expect(index.roofContact(x, z, 0, 2)).toBeUndefined()
})
