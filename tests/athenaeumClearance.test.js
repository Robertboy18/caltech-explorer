import * as T from 'three'
import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { eastDrive, underDrive, westDrive } from '../src/world/athenaeum/athenaeumPlan'
import { pointed } from '../src/world/athenaeum/athenaeumShapes'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { athenaeum } from '../src/world/athenaeum/east'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlock } from '../rooms/playfield'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'

const club = structuredClone(data.buildings.find(o => o.code === '061'))
placeBuilding(club, grid.elevation)
const base = club.base, at = buildingIndex([club]), wet = waterEdges(data)
const contacts = createContacts(), steps = stepIndex()
const batch = new Batch({ add: steps.add, shrubs: [], blooms: [], contacts }, [])
athenaeum(batch, club, grid.elevation)
const ground = walkingSurface(survey, grid.elevation, steps)
ground.contacts = contacts
const geometry = new T.BufferGeometry()
geometry.setAttribute('position', new T.BufferAttribute(batch.p.slice(0, batch.count * 3), 3))
const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))

// All heights here are above the club datum. Returns the distance to the mesh.
function reach(x, z, height, direction) {
  const ray = new T.Raycaster(new T.Vector3(x, base + height, z), new T.Vector3(...direction))
  return ray.intersectObject(mesh)[0]?.distance ?? Infinity
}
const flight = (x, z, height) => flightBlocked(at, wet, ground, x, z, base + height)

// `place` maps a distance along the wall to x, z in the middle of its
// thickness. `out` points away from the porch.
const spring = 4.22
const arches = [
  ...westDrive.openings.map(v => ({ name: 'west ' + v, radius: westDrive.radius, rise: 1.72,
    place: u => [316.61, v + u], out: [-1, 0, 0] })),
  ...eastDrive.openings.map(v => ({ name: 'east ' + v, radius: eastDrive.radius, rise: 2.65,
    place: u => [325.38, v + u], out: [1, 0, 0] })),
  { name: 'south', radius: 1.8, rise: 2.15, place: u => [321 + u, 127.01], out: [0, 0, 1] },
]

test('the clear space in all six arches follows the drawn curve', () => {
  for (const { name, radius, rise, place, out } of arches) {
    const curve = pointed(radius, rise)
    for (let i = 1; i < 24; i++) {
      for (const [ext, open] of [[-0.1, true], [0.1, false]]) {
        const [u, up] = curve(i, ext), [x, z] = place(u), height = spring + up
        const label = [name, i, ext].join()
        expect(underDrive(x, z, height), label).toBe(open)
        // From a metre outside, the wall's faces are within 1.4 m.
        const hit = reach(x + out[0], z + out[2], height, out.map(v => -v))
        expect(hit > 1.4, label).toBe(open)
      }
    }
  }
})

test('the columns, corner piers and entrance wall stay solid beside the open bays', () => {
  for (const height of [3.6, 4.1, 5, 6.5]) {
    for (const [x, z] of [
      ...westDrive.columns.map(v => [316.61, v]), ...eastDrive.columns.map(v => [325.38, v]),
      [316.61, 114.5], [325.38, 114.5], [316.61, 126.01], [325.38, 126.01],
      [317.8, 127.01], [324.2, 127.01], [321, 113.7],
    ]) expect(underDrive(x, z, height), [x, z, height].join()).toBe(false)
  }
})

test('the porch is open up to the timber beams, apart from its hanging lantern', () => {
  const beam = 5 + reach(321, 119.012, 5, [0, 1, 0])
  expect(beam).toBeCloseTo(7.09, 2)
  for (const [x, z] of [[321, 119.012], [317.3, 115], [324.7, 126.3]]) {
    for (const height of [3.5, 4.3, 5.5, beam - 0.02])
      expect(underDrive(x, z, height), [x, z, height].join()).toBe(true)
    for (const height of [beam + 0.02, 7.5, 8.5])
      expect(underDrive(x, z, height), [x, z, height].join()).toBe(false)
  }
  const foot = 4 + reach(319.15, 118.9, 4, [0, 1, 0])
  expect(foot).toBeGreaterThan(4.89)
  expect(foot).toBeLessThan(5)
  expect(underDrive(319.1, 118.9, 4.85)).toBe(true)
  for (const height of [4.95, 5.5, 6.1]) expect(underDrive(319.1, 118.9, height)).toBe(false)
  expect(underDrive(319.55, 118.9, 5.5)).toBe(true)
})

test('flight crosses the drive through facing arches and leaves by the south arch', () => {
  for (const height of [3.4, 3.6, 4.6]) {
    for (let x = 315.5; x < 326.5; x += 0.07)
      expect(flight(x, 123.5, height), [x, height].join()).toBeFalsy()
    for (let z = 121; z < 128.5; z += 0.07)
      expect(flight(321, z, height), [z, height].join()).toBeFalsy()
  }
  expect(flight(321, 121, 7.3)).toBeTruthy()
})

test('a low fly-through stays below the arches after movement in solo and shared worlds', () => {
  for (const z of westDrive.openings) {
    const x = 316.61, y = ground(x,z) + 3
    expect(flightBlocked(at,wet,ground,x,z,y)).toBeFalsy()
    expect(settledAltitude(at,ground,{x,z,alt:3})).toBe(3)
    expect(flightBlock({x,z,y})).toBe(false)
  }
  // Moving the camera inside the actual ceiling still lifts it clear.
  expect(settledAltitude(at,ground,{x:321,z:121,alt:8})).toBeGreaterThan(8)
})
