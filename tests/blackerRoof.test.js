import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { blackerLip, connector, connectorHeight } from '../src/world/houses/blackerRoof'
import { houseRoofs } from '../src/world/houses/tileRoofs'
import { flightPanels } from '../scripts/flight-panels.mjs'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { rejected, roofSamples, steps, topSurface } from './roofSamples'
import { grid } from './terrainFixture'

const site = roofSamples('060')
site.top = topSurface(site)
const blacker = site.o
const index = buildingIndex([blacker])
const dry = () => false
const flying = (x, z, eye) => flightBlocked(index, dry, grid.elevation, x, z, eye)
const floor = blacker.base + blacker.h

function mesh(draw) {
  const b = new Batch()
  draw(b)
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(b.p.slice(0, b.count * 3), 3))
  return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }))
}
const roofs = mesh(b => expect(houseRoofs(b, blacker)).toBe(true))
const cast = (from, to) =>
  new Raycaster(new Vector3(...from), new Vector3(...to).normalize()).intersectObject(roofs)[0]
const topAt = (x, z) => cast([x, 30, z], [0, -1, 0])?.point.y

test('the connector draws the surveyed slopes at the analytic height', () => {
  for (const [x, z] of [
    [212, 158.2], [217, 160], [226, 158.7], // north slope
    [212, 165.1], [217, 163.5], [226, 164.6], // south slope
    [204.9, 161.2], [229.6, 162.3], // hipped ends
  ]) expect(topAt(x, z), `${x}, ${z}`).toBeCloseTo(connectorHeight(x, z), 2)
  expect(connectorHeight(217, 160)).toBeCloseTo(10.575, 2)
})

test('eaves, ridge and lips match the LA B23 fits', () => {
  expect(connectorHeight(217, connector.north)).toBeCloseTo(9.8, 5)
  expect(connectorHeight(217, connector.south)).toBeCloseTo(9.8, 5)
  for (const x of [209, 217, 226]) expect(connectorHeight(x, 161.7)).toBeCloseTo(11.08, 5)
  // Both slopes carry on past the walls, to lips seen in the returns.
  expect(connectorHeight(217, 167)).toBeCloseTo(9.47, 1)
  expect(connectorHeight(217, 167.8)).toBeCloseTo(9.23, 1)
  expect(connectorHeight(217, 155.9)).toBeCloseTo(9.36, 1)
  // The hipped ends leave the middle of both lips full height.
  for (const x of [209, 218, 226]) expect(connectorHeight(x, 167)).toBeCloseTo(connectorHeight(217, 167), 9)
  for (const [x, z] of [[203.44, 161], [231.11, 161], [217, 155.8], [217, 167.9], [235, 150]])
    expect(connectorHeight(x, z)).toBeUndefined()
})

test('the raised storey is closed and repeats the casements on every face', () => {
  const { left, north, right, south } = connector
  const walls = mesh(b => houseRoofs(b, blacker))
  const ray = new Raycaster()
  // Rays stay under the overhangs, which start 18 cm below their tile.
  for (const y of [floor + .1, 7, 9]) for (const [from, to] of [
    [[left - 1, y, 161], [1, 0, 0]],
    [[right + 1, y, 161], [-1, 0, 0]],
    [[217.5, y, north - 1], [0, 0, 1]],
    [[217.5, y, south + 1], [0, 0, -1]],
  ]) {
    ray.set(new Vector3(...from), new Vector3(...to))
    expect(Math.abs(ray.intersectObject(walls)[0].distance - 1), `${from}`).toBeLessThan(.25)
  }
  const panes = []
  houseRoofs({ quad() {}, box: (...a) => { if (a[6] === '#374955') panes.push(a) } }, blacker)
  const face = (x, z) => panes.filter(p => Math.abs(p[0] - x) < .3 || Math.abs(p[2] - z) < .3)
  expect(face(-99, south)).toHaveLength(8)
  expect(face(-99, north)).toHaveLength(8)
  expect(face(left, -99)).toHaveLength(2)
  expect(face(right, -99)).toHaveLength(2)
  for (const [, y] of panes) {
    expect(y - .93).toBeGreaterThan(floor + .1)
    expect(y + .98).toBeLessThan(9.8 - connector.thick)
  }
})

test('the lower hips to the east keep their heights', () => {
  expect(topAt(232.5, 160)).toBeCloseTo(7.558, 2) // west slope of the crossing wing
  expect(topAt(250, 165)).toBeCloseTo(7.486, 2)
  expect(topAt(264, 160)).toBeCloseTo(7.267, 2)
})

// Every drawn triangle, trim and chimneys included.
test('flight heights follow the drawn roof over the whole house', () => {
  const [l, t, r, d] = blacker.bounds
  let checked = 0
  for (let x = l + .13; x < r; x += .47)
    for (let z = t + .11; z < d; z += .53) {
      if (!inside(blacker.p, x, z)) continue
      const y = site.top(x, z), query = roofAt(blacker, x, z)
      expect(y - query, `${x}, ${z}: ${y} above ${query}`).toBeLessThan(.46)
      if (![[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([u, v]) => inside(blacker.p, x + u, z + v))) continue
      expect(query - y, `${x}, ${z}: ${query} over ${y}`).toBeLessThan(.25)
      checked++
    }
  expect(checked).toBeGreaterThan(3000)
  expect(blacker.top).toBeGreaterThanOrEqual(11.18)
}, 30000)

test('the lips block a flyer but leave the air under them', () => {
  for (const x of [209, 218, 226]) {
    expect(site.top(x, 167)).toBeCloseTo(connectorHeight(x, 167), 2)
    expect(inside(blacker.p, x, 167)).toBe(false)
    expect(flying(x, 167, 9.5)).toBeTruthy()
    expect(flying(x, 167, 7.9)).toBeFalsy()
    const ground = grid.elevation(x, 167)
    expect(settledAltitude(index, grid.elevation, { x, z: 167, alt: 9.5 - ground }))
      .toBeCloseTo(11.55 - ground, 1)
    expect(flying(x, 167, 11.6)).toBeFalsy()
    expect(flying(x, 156.5, 9.5)).toBeTruthy()
    expect(flying(x, 156.5, 7.9)).toBeFalsy()
  }
  expect(blackerLip(217, 168.5, 9, 10)).toBeUndefined()
})

test('a sightline meets the projecting lip and passes under it', () => {
  // Neither end belongs to Blacker, whose own labels it never hides.
  const along = y => obscured(index, { x: 200, y, z: 167 }, { x: 230, y, z: 167 })
  expect(along(9.4)).toBe(true)
  expect(along(7.5)).toBe(false)
})

test('the connector has its own chimneys, high enough to stop a flyer', () => {
  for (const x of [204.2, 230.2]) {
    expect(site.top(x, 161.7)).toBeGreaterThan(12.3)
    expect(flying(x, 161.7, 13.2)).toBeTruthy()
  }
})

test('the room map gets both lips as thin sloping panels', () => {
  const buildings = ['014', '057', '060'].map(code => {
    const o = structuredClone(data.buildings.find(b => b.code === code))
    placeBuilding(o, grid.elevation)
    return o
  })
  const ground = Object.assign((x, z) => grid.elevation(x, z), { terrain: grid.elevation })
  const panels = flightPanels(buildings, ground)
  const at = (x, z, y) =>
    panels.some(([l, r, t, b, lo, hi]) => x >= l && x <= r && z >= t && z <= b && y > lo && y < hi)
  for (const z of [156.2, 167.4]) {
    expect(at(217, z, connectorHeight(217, z))).toBe(true)
    expect(at(217, z, 8)).toBe(false)
  }
})

test('the room map never refuses a pose the browser allows at either lip', () => {
  const buildings = ['014', '057', '060'].map(code => {
    const o = structuredClone(data.buildings.find(b => b.code === code))
    placeBuilding(o, grid.elevation)
    return o
  })
  const ground = Object.assign((x, z) => grid.elevation(x, z), { terrain: grid.elevation })
  const panels = flightPanels(buildings, ground)
  const zs = [...steps(155.6, 157.4, .045), ...steps(165.9, 168.1, .045)]
  expect(rejected(panels, flying, [203.3, 217, 231.25], zs, [9, 12.8])).toEqual([])
})
