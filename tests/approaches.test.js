import { hameetman } from '../src/world/hameetman/hameetman'
import { diningCourt } from '../src/world/grounds/plazas'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { averyTables, patioFurniture } from '../src/world/hameetman/terrace'
import { courtArcades } from '../src/world/houses/residenceArcades'
import { averyBarrier } from '../src/world/avery/avery'
import { expect, test } from 'vitest'
import { grid, survey } from './terrainFixture'
import data from '../public/data/campus.json'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { obstruction } from '../src/gameplay/navigation'
import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { waterEdges } from '../src/gameplay/water'
import { acceptMove } from '../rooms/motion'
import { createWorld } from '../rooms/world'
import { canRide, ride, tyreRadius } from '../src/gameplay/motion'
import { staticBlock } from '../rooms/playfield'
import { createContacts } from '../src/gameplay/contacts'
import { wilsonDrive } from '../src/world/wilson/wilsonDrive'

const height = grid.elevation

function rideSegments(line, ground, blocked) {
  for (const path of [line, [...line].reverse()]) {
    const [[startX, startZ], [secondX, secondZ]] = path
    const p = { x: startX, z: startZ, yaw: Math.atan2(secondX - startX, startZ - secondZ) }
    for (const [i, [x, z]] of path.slice(1).entries()) {
      const [a, b] = path[i]
      const delta = Math.atan2(x - a, b - z) - p.yaw
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      const yaw = p.yaw + turn
      ride(p, turn, 0, ground, blocked)
      expect(p.yaw).toBeCloseTo(yaw)
      ride(p, 0, Math.hypot(x - a, z - b), ground, blocked)
      expect(p.x).toBeCloseTo(x)
      expect(p.z).toBeCloseTo(z)
    }
  }
}

test('the Young service lane follows the dip and comes up at the far parking aisle', () => {
  for (const [x, z, y] of [
    [60.33, 233.63, -5.97],
    [62.73, 241.25, -6.51],
    [65.14, 248.87, -7.03],
    [67.69, 256.97, -6.9],
  ])
    expect(Math.abs(height(x, z) - y)).toBeLessThan(0.1)
})

test('the Wilson garage lanes follow ground returns all the way down to the gate', () => {
  // Rounded B23 class 2 medians within 1.5 m of the drive centre.
  for (const [x, y] of [
    [-257.46, -2.97],
    [-261.44, -3.39],
    [-265.41, -3.82],
    [-269.38, -4.34],
    [-273.35, -4.77],
    [-275.34, -5.01],
    [-276.83, -5.1],
  ])
    expect(Math.abs(height(x, 350.1) - y)).toBeLessThan(0.14)
  for (const z of [346.5, 348, 350.1, 352.2, 353.8]) {
    for (let x = -257; x > -277.9; x -= 0.25) {
      const step = height(x - 0.25, z) - height(x, z)
      expect(step).toBeGreaterThan(-0.04)
      expect(step).toBeLessThan(0.005)
    }
  }
  // The upper path west of the garage runs beside a second sunken lane.
  for (let z = 342; z <= 353; z++) expect(Math.abs(height(-294, z) + 2)).toBeLessThan(0.13)
})

test('both lanes stop a bicycle before the closed gate and retain the sides', () => {
  const solids = createContacts()
  wilsonDrive({ steps: { solids }, box() {}, quad() {} })
  const ground = Object.assign((x, z) => height(x, z), { solids })
  const gatehouse = structuredClone(data.buildings[792])
  placeBuilding(gatehouse, ground)
  const at = buildingIndex([gatehouse]),
    wet = waterEdges(data)
  const blocked = (x, z, wheel) => obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)
  const end = alignPaths(data.paths)[305][0].at(-1)[0]
  for (const z of [347.8, 352.4]) {
    const p = { x: -256, z, yaw: -Math.PI / 2 }
    ride(p, 0, 28, height, blocked)
    expect(p.x).toBeLessThanOrEqual(end)
    expect(p.x).toBeGreaterThan(-277)
    ride(p, 0, -21, height, blocked)
    expect(p.x).toBeGreaterThan(-256)
  }
  for (const z of [345.48, 354.72]) expect(blocked(-268, z)).toBe(true)
})

test('the revised approaches clear the Avery posts and leave the adjacent paths in place', () => {
  const aligned = alignPaths(data.paths)
  expect(aligned[473][0]).toEqual(data.paths[473][0])
  expect(aligned[547][0].at(-1)).toEqual([-76.47, 39.42])
  const line = aligned[462][0]
  const blocked = (x, z, wheel) =>
    averyBarrier(x, z, 0, wheel ? tyreRadius : 0.52) ||
    averyTables.some(([u,v]) => Math.hypot(x - u, z - v) < 1.28 + (wheel ? tyreRadius : 0.52))
  rideSegments(line, height, blocked)
})

test('Avery’s uphill ramp and the route around the canopy stay clear in both directions', () => {
  const contacts = createContacts()
  const mesh = { contacts, box() {}, cyl() {}, quad() {} }
  courtArcades(mesh, height)
  patioFurniture(mesh, height, averyTables)
  const building = structuredClone(data.buildings.find(b => b.code === '099'))
  placeBuilding(building, height)
  const ground = walkingSurface(survey, height, stepIndex())
  ground.contacts = contacts
  const at = buildingIndex([building]), wet = waterEdges(data)
  const blocked = (x, z, wheel) => !!obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)
  for (const x of [155.85, 156.46, 161]) {
    for (let j = 0; j <= 141; j++) {
      const z = -278.5 - j * .1
      expect(obstruction(at, wet, ground, x, z), `walk ${x},${z}`).toBeFalsy()
      expect(staticBlock(x,z), `room ${x},${z}`).toBe(false)
    }
    rideSegments([[x, -278.5], [x, -292.6]], ground, blocked)
  }
  rideSegments(alignPaths(data.paths)[462][0], ground, blocked)
  for (const [x,z] of averyTables) {
    expect(blocked(x,z)).toBe(true)
    expect(staticBlock(x,z)).toBe(true)
  }
  for (const z of [-283,-290]) expect(staticBlock(156,z)).toBe(false)
  expect(staticBlock(159.4, -293.8)).toBe(true)
  expect(blocked(159.4, -293.8)).toBe(true)
  expect(blocked(161, -294)).toBe(false)
})

test('a room-selected bike position still has wheel clearance across the east tile boundary', () => {
  const contacts = createContacts()
  const mesh = { contacts, box() {}, cyl() {}, quad() {} }
  courtArcades(mesh, height)
  patioFurniture(mesh, height, averyTables)
  const house = structuredClone(data.buildings.find(b => b.code === '099'))
  placeBuilding(house, height)
  const ground = walkingSurface(survey, height, stepIndex())
  ground.contacts = contacts
  const at = buildingIndex([house]), wet = waterEdges(data)
  const blocked = (x,z,wheel) => !!obstruction(at,wet,ground,x,z,undefined,true,wheel)
  const x=166.95, z=-283.75, yaw=.63
  const a={id:1}, b={id:2,pose:{x,z,y:ground(x,z),yaw,pitch:0,mode:2,room:''}}
  const s={players:[a,b],world:createWorld(Date.UTC(2026,11,20)),carts:[]}
  expect(canRide(x,z,yaw,ground,blocked)).toBe(true)
  const {pose,correct} = acceptMove(s,a,{...b.pose},2000,true)
  expect(correct).toBe(true)
  expect(canRide(pose.x,pose.z,pose.yaw,ground,blocked)).toBe(true)
  expect([.12,-.12].some(d=>ride({...pose},0,d,ground,blocked))).toBe(true)
})

test('the Browne crossing clears the bins, both chair rows and the Hameetman landing', () => {
  const steps = stepIndex()
  const contacts = createContacts()
  const mesh = { steps, contacts, box() {}, cyl() {}, quad() {}, shape() {}, tread: steps.add }
  const building = structuredClone(data.buildings.find((b) => b.code === '051'))
  placeBuilding(building, height)
  hameetman(mesh, building)
  steps.shrubs = []
  diningCourt(mesh, height)
  // Leave the paved approach to the western umbrella table clear.
  expect(steps.shrubs.some(([x, , z]) => x > 137 && x < 138 && z > 4 && z < 8)).toBe(false)
  const ground = walkingSurface(survey, height, steps)
  ground.contacts = contacts
  const at = buildingIndex([building]),
    wet = waterEdges(data)
  const blocked = (x, z, wheel) => obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)
  const paths = alignPaths(data.paths)
  for (const id of [68, 414, 445]) rideSegments(paths[id][0], ground, blocked)
  expect(blocked(137.48, 17.76, false)).toBeTruthy()
})
