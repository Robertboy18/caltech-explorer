import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { northWalk, northWalkBarrier, passage } from '../src/world/chen/chen'
import { arrivalBlock, flightBlock, nearDetail, staticBlock } from '../rooms/playfield.js'
import { east, frontZ, rail, turnZ, walkX, west } from '../src/world/chen/chenPlan'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { isWindow, reflects } from '../src/materials/glazing'
import { ride } from '../src/gameplay/motion'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'

test.each([-346.9,-345.1,-343.9,-342,-339.56])('Wilson marker covers both clearance tiles at z=%s', z => {
  const cap=grid.elevation(-230.45,-343.32)+1.94
  for (const x of [-230.75,-230.45,-230.17]) {
    expect(nearDetail(x,z,0)).toBe(true)
    expect(staticBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z,true)).toBe(true)
    expect(flightBlock({x,z,y:cap+.94})).toBe(true)
    expect(flightBlock({x,z,y:cap+1.06})).toBe(false)
  }
  for (const x of [-240.47,-235,-231.72,-229.04]) {
    expect(staticBlock(x,z), String(x)).toBe(false)
    expect(flightBlock({x,z,y:cap+.85}), String(x)).toBe(false)
  }
})

function walk(y = 0) {
  const steps = stepIndex()
  const panels = [],
    solid = [],
    columns = [],
    tableParts = []
  const b = {
    steps,
    contacts: steps.solids,
    box: (...box) => solid.push(box),
    cyl: (...part) => (part[4] > 1 ? columns : tableParts).push(part),
    tread: steps.add,
  }
  northWalk(b, { box: (...box) => panels.push(box) }, y)
  passage(b, y)
  return { steps, panels, solid, columns, tableParts }
}

test('room visitors pass down the bridge axis but stop at the passage pier', () => {
  expect(staticBlock(walkX, -293.6)).toBe(false)
  expect(staticBlock(-165.22, -293.6)).toBe(true)
})

test('the Chen bridge changes from stone to glass without narrowing the walkway', () => {
  const { steps, panels, solid } = walk()
  for (const sign of [-1, 1]) {
    const edge = walkX + sign * rail
    const side = panels.filter(([x]) => x === edge)
    const joint = side[0][2] - side[0][5] / 2
    expect(joint).toBeGreaterThan(-317)
    expect(joint).toBeLessThan(-314)
    expect(side.at(-1)[2] + side.at(-1)[5] / 2).toBeCloseTo(turnZ, 1)
    const wing = solid.find(([x, y, z, w, h, d]) =>
      Math.abs(x - edge) < 0.4 && y > 0 && h > 0.9 && w > 0.25 && d > 3 && z < -316)
    expect(wing).toBeDefined()
    const [x, , z, width, , length] = wing
    expect(x - sign * width / 2).toBeCloseTo(edge - sign * 0.04, 1)
    expect(z + length / 2).toBeCloseTo(joint, 1)
    // The outer face hangs over a deep light well. A camera at deck level
    // must hit the stone there, even when the terrain underneath is low.
    expect(steps.solids.hits(x, z, 0.01, 0.8, 0.9)).toBe(true)
    expect(steps.solids.hits(x, z, 0.01, 1.15, 1.2)).toBe(false)
    const lane = edge - sign * 0.62
    for (let Z = -320; Z < turnZ; Z += 0.1) {
      expect(steps.height(lane, Z, -5)).toBe(0)
      expect(steps.solids.hits(lane, Z, 0.52, 0, 2.1)).toBe(false)
      expect(northWalkBarrier(lane, Z, 0, 0.52)).toBe(false)
    }
  }
})

test('from Del Mar the left jamb is stone and the right storefront continues past paired doors', () => {
  const { solid } = walk()
  const glazing = solid.filter(([, , , , h, , color]) => h > 2 && isWindow(reflects(color)))
  const glazedAt = (x, z) => glazing.some(([X, , Z, , , d]) =>
    Math.abs(x - X) < 0.15 && Math.abs(z - Z) < d / 2)
  expect(glazedAt(east, -305)).toBe(false)
  expect(glazedAt(east, -301.2)).toBe(true)
  for (const z of [-305, -300, -295, -289, -283]) expect(glazedAt(west, z)).toBe(true)
  const leaves = glazing.filter(([x, , z, , , d]) =>
    Math.abs(x - west) < 0.15 && Math.abs(z + 292.9) < 1.2 && d <= 1.1)
  expect(leaves).toHaveLength(2)
  expect((leaves[0][2] + leaves[1][2]) / 2).toBeCloseTo(-292.9)
})

test('two inset joints divide the bridge deck into thirds without adding a walking step', () => {
  const { steps, solid } = walk()
  const joints = solid.filter(([x, y, , w, , d]) =>
    Math.abs(x - walkX) < 1 && Math.abs(y) < 0.01 && w < 0.025 && d > 12.9)
  expect(joints).toHaveLength(2)
  for (const [x, , z] of joints) {
    expect(Math.abs(x - walkX)).toBeCloseTo(rail / 3, 1)
    expect(steps.height(x, z, -4)).toBe(0)
  }
})

test('four piers under the metal soffit leave the bridge axis clear through the passage', () => {
  const { steps, solid, columns, tableParts } = walk()
  expect(tableParts).toHaveLength(12) // top, foot and stem at each of four tables
  expect(columns).toHaveLength(4)
  const depths = columns.map(([, , z]) => z).sort((a, b) => a - b)
  const pairGap = depths[2] - depths[1]
  expect(pairGap).toBeGreaterThan(1.5)
  expect(pairGap).toBeLessThan((depths[1] - depths[0]) / 2)
  expect(pairGap).toBeLessThan((depths[3] - depths[2]) / 2)
  for (const [x, y, z, r, h] of columns) {
    expect(x + r).toBeLessThan(walkX - rail)
    expect(y - h / 2).toBeCloseTo(0)
    expect(y + h / 2).toBeCloseTo(4.45, 1)
    expect(steps.solids.hits(x + r, z, 0.02, 0.1, 2)).toBe(true)
    expect(steps.solids.hits(x, z, 0.22, 4.1, 4.3)).toBe(true)
  }
  for (let z = turnZ; z < frontZ + 3; z += 0.2) {
    expect(steps.solids.hits(walkX, z, 0.82, 0, 2.1)).toBe(false)
  }
  const seams = solid.filter(([, y, , w, , d]) => y > 4.36 && w < 0.04 && d > 25)
  expect(seams.length).toBeGreaterThan(4)
})

test('ride from the garden to the plaza and back, with camera stops on the new masonry', () => {
  const lab = structuredClone(data.buildings.find(({ code }) => code === '018'))
  placeBuilding(lab, grid.elevation)
  const { steps, columns } = walk(lab.base)
  const ground = walkingSurface(survey, grid.elevation, steps)
  const at = buildingIndex([lab])
  const wet = waterEdges(data)
  const blocked = (x, z, wheel) => obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)
  for (const [from, to, yaw] of [[-322, -275, Math.PI], [-275, -322, 0]]) {
    const bike = { x: walkX, z: from, yaw }
    ride(bike, 0, Math.abs(to - from), ground, blocked)
    expect(bike.z).toBeCloseTo(to)
    expect(bike.x).toBeCloseTo(walkX)
    expect(bike.fall).toBeUndefined()
  }
  for (const [x, , z] of columns) {
    expect(flightBlocked(at, wet, ground, x, z, lab.base + 1.7)).toBeTruthy()
    expect(flightBlocked(at, wet, ground, walkX, z, lab.base + 1.7)).toBeFalsy()
  }
})
