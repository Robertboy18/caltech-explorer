import { expect, test } from 'vitest'
import { MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/engine/build'
import { cahill } from '../src/world/cahill/cahill'
import { createContacts } from '../src/gameplay/contacts'
import { district } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { isWindow } from '../src/materials/glazing'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import data from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'

const building = { ...data.buildings.find((o) => o.code === '017') }
placeBuilding(building, grid.elevation)
const contacts = createContacts(), solids = createContacts()
const batch = new Batch({ contacts, solids })
const ground = Object.assign((x, z) => walk(x, z), { contacts, solids })
const at = buildingIndex([building])
const dry = () => false
const blocked = (x, z, y) => flightBlocked(at, dry, ground, x, z, y)
cahill(batch, building)
const shell = batch.mesh(finishTable())
shell.material = new MeshBasicMaterial()
district(shell, shell.material)
const full = shell.geometry
const north = [-52.92, 221.98, -82.79, 225.16]
const east = [-56.61, 259.49, -52.92, 221.98]

// Sample the actual front faces in the two district index buffers. Horizontal
// positions run from left to right in an elevation viewed from the street.
function outside([x, z, X, Z], fraction, depth) {
  const out = new Vector3(z - Z, 0, X - x).normalize()
  const eye = new Vector3(x + fraction * (X - x), building.base + 13, z + fraction * (Z - z))
  return { eye: eye.addScaledVector(out, depth), out }
}

function section(face, fraction, depth = 0.5) {
  const { eye } = outside(face, fraction, depth)
  const hits = new Raycaster(eye, new Vector3(0, -1, 0), 0, 8).intersectObject(shell)
  return hits.map(({ point }) => point.y - building.base)
}

function setback(face, fraction, h) {
  const { eye, out } = outside(face, fraction, 1)
  eye.y = building.base + h
  return new Raycaster(eye, out.negate(), 0, 2).intersectObject(shell)[0].distance
}

test('a low flyover cannot enter the north roof fold or its sloping face', () => {
  expect(at(-71.791, 223.486, 9.96)).toBeFalsy()
  expect(blocked(-71.791, 223.486, 9.96)).toBeTruthy()
  // Cross diagonally from the street and hit the fold before the floor plan.
  for (const [face, u] of [[north, .63], [north, .14], [east, .91]]) {
    const { eye } = outside(face, u, .5)
    const top = section(face, u)[0] + building.base
    const a = outside(face, u - .02, 1.2).eye
    const b = outside(face, u + .02, -.2).eye
    a.y = b.y = top - .07
    const [hit] = new Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b)).intersectObject(shell)
    expect(hit.point.distanceTo(eye.setY(a.y))).toBeLessThan(.2)
    expect(blocked(a.x, a.z, a.y)).toBeFalsy()
    expect(at(hit.point.x, hit.point.z, hit.point.y)).toBeFalsy()
    expect(blocked(hit.point.x, hit.point.z, hit.point.y)).toBeTruthy()
    expect(blocked(eye.x, eye.z, top - 1)).toBeFalsy()
    expect(blocked(eye.x, eye.z, top + 1.4)).toBeFalsy()
    // A full-height contact box would block the air above the outer lip.
    for (const depth of [.25, .5, .73]) {
      const { eye: { x, z } } = outside(face, u, depth)
      for (const height of section(face, u, depth)) {
        const surface = building.base + height
        expect(solids.hits(x, z, .001, surface - .005, surface)).toBe(true)
        expect(solids.hits(x, z, .001, surface + .06, surface + .1)).toBe(false)
      }
    }
  }
})

test('the oblique rear corners of both glazing notches are closed above the light well', () => {
  for (const [u, depth] of [[.271, -1.41], [.88, -.96]]) {
    const { eye: { x, z } } = outside(north, u, depth)
    expect(at(x, z, 6)).toBeFalsy()
    expect(blocked(x, z, 6)).toBeTruthy()
    expect(blocked(x, z, .9)).toBeFalsy()
  }
})

test('the second north slot is solid at the glass and back to the recessed footprint only above the deck', () => {
  expect(at(-78.073, 224.638, 6)).toBeFalsy()
  expect(blocked(-78.073, 224.638, 6)).toBeTruthy()
  for (const depth of [.02, -.4, -.95]) {
    const { eye: { x, z } } = outside(north, .842, depth)
    expect(blocked(x, z, 6)).toBeTruthy()
    expect(blocked(x, z, .9)).toBeFalsy()
  }
  for (const bike of [false, true]) {
    for (let x = -78.1; x <= -51; x += .2)
      expect(obstruction(at, dry, ground, x, 228.18, undefined, bike)).toBeFalsy()
  }
})

for (const [view, z] of [
  ['close', 214],
  ['midrange', 147],
]) {
  test(`Cahill's two ribbons wrap the tip at ${view}`, () => {
    shell.userData.range(new Vector3(-50, 0, z), true, false, 'low')
    expect(shell.geometry === full).toBe(view === 'close')
    for (const [face, fraction] of [
      [north, 0.035],
      [east, 0.969],
    ]) {
      const sill = setback(face, fraction, 6.42)
      expect(sill).toBeGreaterThan(setback(face, fraction, 7.62) + 0.04)
      expect(setback(face, fraction, 9.78)).toBeCloseTo(sill, 2)
    }
  })
  test(`Cahill's second north reveal clears the sill and extends to the deck at ${view}`, () => {
    shell.userData.range(new Vector3(-50, 0, z), true, false, 'low')
    // The Facilities outline notches in between x = -77.05 and -79.10.
    for (const u of [0.82, 0.86]) {
      expect(section(north, u)).toHaveLength(0)
      for (const h of [4.29, 6.42, 8.5, 9.78, 11.24])
        expect(setback(north, u, h)).toBeGreaterThan(0.95)
    }
    expect(setback(north, 0.23, 4.29)).toBeLessThan(0.9)
  })
  test(`Cahill's second north reveal uses a window finish at ${view}`, () => {
    const { eye, out } = outside(north, .842, 1)
    shell.userData.range(new Vector3(-50, 0, z), true, false, 'low')
    const [{ face }] = new Raycaster(eye.setY(6), out.negate(), 0, 2).intersectObject(shell)
    for (const i of [face.a, face.b, face.c])
      expect(isWindow(shell.geometry.attributes.glazing.getX(i))).toBe(true)
  })
  test(`Cahill's folded sunshades step around the corner and stay single at ${view}`, () => {
    shell.userData.range(new Vector3(-50, 0, z), true, false, 'low')
    // Caltech's northeast photograph and the two California Blvd passes show
    // a clear tip, a short hood approaching the slot, and a long lower sill.
    expect(section(north, 0.04)).toHaveLength(0)
    const hood = section(north, 0.14)
    expect(hood).toHaveLength(1)
    expect(hood[0]).toBeGreaterThan(6.9)
    expect(hood[0]).toBeLessThan(7.5)
    expect(section(north, 0.22)).toHaveLength(0)
    const northRun = section(north, 0.63)
    expect(northRun).toHaveLength(2)
    const [eave, sill] = northRun
    expect(eave).toBeGreaterThan(11.4)
    expect(sill).toBeLessThan(6)
    expect(section(north, 0.63, 0.25)[1] - sill).toBeGreaterThan(0.1)
    const returned = section(east, 0.91)
    expect(returned).toHaveLength(1)
    expect(returned[0]).toBeCloseTo(sill, 2)
  })
}
