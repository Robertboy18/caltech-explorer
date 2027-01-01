import { canRide } from '../src/gameplay/motion'
import { Scene } from 'three'
import { test, expect, vi } from 'vitest'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { catalog, nearby } from '../src/interiors/interiors'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { createContacts } from '../src/gameplay/contacts'
import { lilyPools } from '../src/world/grounds/plazas'
import { reflects, isWindow } from '../src/materials/glazing'
import { pondSculpture, ramoWall, ramoSigns } from '../src/world/baxter/ramoFront'
import { waterEdges } from '../src/gameplay/water'
import { ramoDoors, atRamoDoor } from '../src/world/baxter/ramoPlan'
import campus from '../public/data/campus.json'
import { walk, grid } from './terrainFixture'

const o = structuredClone(campus.buildings.find((b) => b.code === '077'))
placeBuilding(o, grid.elevation)
const lookup = buildingIndex([o]),
  wet = waterEdges(campus)
test('the folded entrance has two recessed bays and a solid ribbed panel', () => {
  for (const [x, z] of [
    [5.19, -37.35],
    [18.141, -37.48],
    [11.68, -33.89],
    [14.2, -34.34],
    [2.8, -34.34],
  ])
    expect(lookup(x, z, 2)).toBeFalsy()
  for (const [x, z] of [
    [11.66, -34.15],
    [16.07, -35.83],
    [4.04, -37.92],
    [19.124, -37.97],
    [22.06, -35.62],
  ])
    expect(lookup(x, z, 2)).toBe(o)
  const first = o.p
  placeBuilding(o, grid.elevation)
  expect(o.p).toEqual(first)
})
test('the two Ramo inscriptions sit on the back walls of opposite recesses', () => {
  const scene = new Scene()
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillText() {} }) }) })
  try {
    ramoSigns(scene)
    const [left, right] = scene.children
    expect(left.position.x).toBeCloseTo(4.165)
    expect(right.position.x).toBeCloseTo(19.185)
    for (const plane of [left, right]) {
      expect(plane.position.z).toBeLessThan(-37.72)
      expect(plane.position.z).toBeGreaterThan(-37.81)
    }
  } finally {
    vi.unstubAllGlobals()
    const [sign] = scene.children
    sign?.material.map.dispose()
    sign?.material.dispose()
    sign?.geometry.dispose()
  }
})

test('the four panes in each pair of doors use tinted glass at dusk', () => {
  for (const { edge } of ramoDoors) {
    const panes = []
    ramoWall(
      {},
      edge,
      2.3,
      (...face) => {
        if (isWindow(reflects(face[5]))) panes.push(face[6])
      },
      () => {},
    )
    expect(panes).toHaveLength(4)
    expect(panes.every((glow) => glow > 0 && glow < 0.2)).toBe(true)
  }
})

test('the old piers are clear and the approaches stop riders outside each door', () => {
  for (const x of [2.8, 14.2])
    for (const bike of [true, false])
      expect(obstruction(lookup, wet, walk, x, -34.34, undefined, bike)).toBeFalsy()
  for (const door of ramoDoors) {
    const { x, z, yaw } = door
    expect(atRamoDoor(door)).toBe(door)
    for (const bike of [false, true]) {
      for (let v = -31; v >= z; v -= 0.08)
        expect(obstruction(lookup, wet, walk, x, v, undefined, bike)).toBeFalsy()
      const past = [x + 1.12 * Math.sin(yaw), z - 1.12 * Math.cos(yaw)]
      // A bike's middle may come closer than it did, but its front wheel
      // still meets the wall before the rider gets there.
      if (bike)
        expect(
          canRide(...past, yaw, walk, (a, b, wheel) =>
            obstruction(lookup, wet, walk, a, b, undefined, !wheel, wheel)),
        ).toBe(false)
      else expect(obstruction(lookup, wet, walk, ...past, undefined, false)).toBeTruthy()
    }
  }
  expect(atRamoDoor({ x: 11.7, z: -33 })).toBeUndefined()
  expect(atRamoDoor({ x: -5, z: -94 })).toBeUndefined()
})

test('the door prompts distinguish Ramo from the shared Baxter footprint', () => {
  const list = catalog([o], [{ name: 'Ramo Auditorium', code: '077' }])
  for (const door of ramoDoors) expect(nearby(list, door)).toBe(list[1])
  for (const x of [-0.5, 11.7, 24.1]) expect(nearby(list, { x, z: -34 })).toBeUndefined()
  expect(nearby(list, { x: -1, z: -85 })).toBe(list[0])
})
test('the revised pond clears the west paving and the full width of both walks', () => {
  for (const x of [-5.76, -4.25, -2.13]) expect(wet(x, -26.75, 1.02)).toBe(false)
  for (const x of [-0.42, 4.32, 30.71])
    for (const z of [-29.07, -24.66, -23.58]) expect(wet(x, z)).toBe(true)
  const [[east], [west]] = alignPaths([campus.paths[41], campus.paths[515]])
  expect(east[2]).toEqual(west[0])
  for (const [line, pad] of [
    [east, 1.61],
    [west, 1.41],
  ]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const n = Math.ceil(10 * Math.hypot(u - x, v - z))
      for (let j = 0; j <= n; j++) {
        const X = x + ((u - x) * j) / n,
          Z = z + ((v - z) * j) / n
        expect(wet(X, Z, pad), [X, Z].join()).toBe(false)
      }
    }
  }
})

test('the east rim and bronze stop low cameras below their tops, with room to cycle past', () => {
  const contacts = createContacts(),
    b = { contacts, box() {}, quad() {} }
  lilyPools(b)
  const floor = Object.assign((x, z) => walk(x, z), { contacts })
  expect(obstruction(lookup, wet, floor, 30.86, -24, 0.77, true)).toBeTruthy()
  expect(obstruction(lookup, wet, floor, 30.86, -24, 1.1, true)).toBeFalsy()
  for (let z = -31; z <= -21; z += 0.125) {
    expect(obstruction(lookup, wet, floor, 32.68, z, undefined, true)).toBeFalsy()
    const slope = (floor(32.68, z + 0.125) - floor(32.68, z)) * 8
    expect(slope).toBeGreaterThan(-0.083)
    expect(slope).toBeLessThan(0.01)
  }
  pondSculpture(b, walk)
  expect(obstruction(lookup, wet, floor, 11.54, -20.79, undefined, true)).toBeTruthy()
  expect(obstruction(lookup, wet, floor, 11.54, -21.89, undefined, true)).toBeFalsy()
  expect(obstruction(lookup, wet, floor, 11.54, -20.79, 2.5, true)).toBeFalsy()
})
