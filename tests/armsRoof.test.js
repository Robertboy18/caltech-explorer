import { test, expect } from 'vitest'
import { roofAt, occupied } from '../src/gameplay/geo'
import { flightBlock } from '../rooms/playfield'
import { roofSamples } from './roofSamples'
const { o, top } = roofSamples('025')

const probes = [
  [-139, 116, 14.48],
  [-142.2, 116, 15.13],
  [-123.4, 114, 17.08],
  [-123.4, 117.16, 17.67],
  [-109, 124, 17.26],
  [-114.25, 117.5, 18.05],
  [-116, 114, 18.08],
  [-124, 127.9, 16.2],
  [-124, 134, 13.13],
  [-128, 131, 12.89],
  [-130, 137, 10.23],
  [-128, 139.7, 11.15],
  [-120, 133.27, 2.15],
]

test('the north stair bay, service runs and south wing share the survey heights', () => {
  expect(o.top).toBeCloseTo(18.08, 3)
  for (const [x, z, y] of probes) {
    expect(top(x, z), [x, z]).toBeCloseTo(y, 3)
    expect(roofAt(o, x, z), [x, z]).toBeCloseTo(y, 3)
    expect(occupied([o], x, z, y - 0.2), [x, z]).toBe(o)
    expect(occupied([o], x, z, y + 0.6), [x, z]).toBeFalsy()
  }
})
test('the eastern service approach descends toward the south and clears the upper floors', () => {
  let previous = 2.15
  for (let z = 133.98; z < 136.69; z += 0.125) {
    const y = top(-120, z)
    expect(y).toBeLessThan(previous)
    expect(y).toBeGreaterThan(0.76)
    expect(roofAt(o, -120, z)).toBeCloseTo(y, 3)
    previous = y
  }
})
test('the private flight map respects stepped parapets and leaves the lower deck open above', () => {
  for (const [x, z, y] of probes) {
    expect(flightBlock({ x, z, y: y - 0.2 }), [x, z, y]).toBe(true)
    expect(flightBlock({ x, z, y: y + 1.65 }), [x, z, y]).toBe(false)
  }
})

test('the southern parapet reaches the rear chord and both raised volumes replace the main rim', () => {
  for (const x of [-134.1, -120.86]) {
    for (const z of [127.39, 127.58, 127.7]) {
      expect(top(x, z)).toBeCloseTo(11.15, 3)
      expect(roofAt(o, x, z)).toBeCloseTo(11.15, 3)
    }
  }
})

test('flight positions packed just inside the stepped edges respect the local roof', () => {
  for (const [x, z] of [
    [-134.24, 128.24],
    [-119.52, 133.6],
    [-120.72, 134.08],
  ]) {
    expect(flightBlock({ x, z, y: top(x, z) - 0.01 })).toBe(true)
    expect(flightBlock({ x, z, y: top(x, z) + 1.65 })).toBe(false)
  }
  const x = -126.4,
    z = 113.5
  expect(flightBlock({ x, z, y: top(x, z) + 1.46 })).toBe(false)
})

test('the west shoulder reaches the slanted rear wall in client and room', () => {
  const x = -140,
    z = 127.37
  expect(top(x, z)).toBeCloseTo(14.48, 3)
  expect(roofAt(o, x, z)).toBeCloseTo(top(x, z), 3)
  expect(flightBlock({ x, z, y: 13.1 })).toBe(true)
})
test('a saved flight clears the south crown and its higher parapet on the first reset', async () => {
  const { buildingIndex, settledAltitude } = await import('../src/gameplay/geo')
  const { flightBlocked } = await import('../src/gameplay/navigation')
  const { walk } = await import('./terrainFixture')
  const at = buildingIndex([o]),
    x = -127.47,
    z = 139.8
  const alt = settledAltitude(at, walk, { x, z, alt: 10.3 - walk(x, z) })
  expect(flightBlocked(at, () => false, walk, x, z, alt + walk(x, z))).toBeFalsy()
  expect(flightBlock({ x, y: alt + walk(x, z), z })).toBe(false)
  expect(settledAltitude(at, walk, { x, z, alt })).toBeCloseTo(alt, 4)
})
test('the overhanging east lip clears low flight but stops the eye at its own height', async () => {
  const { buildingIndex } = await import('../src/gameplay/geo')
  const { flightBlocked } = await import('../src/gameplay/navigation')
  const { walk } = await import('./terrainFixture')
  const at = buildingIndex([o]),
    x = -120.68,
    z = 133.6
  expect(flightBlocked(at, () => false, walk, x, z, 10.1)).toBeTruthy()
  expect(flightBlock({ x, y: 10.1, z })).toBe(true)
  expect(flightBlocked(at, () => false, walk, x, z, 7.2)).toBeFalsy()
  expect(flightBlock({ x, y: 7.2, z })).toBe(false)
})

test('the shared map closes the join between the two deck heights',()=>{
  for (const [x,y] of [[-131.1,14.48],[-127.1,10.23],[-120.9,10.23]]){
    const z=127.36
    expect(top(x,z)).toBeCloseTo(y,3)
    expect(flightBlock({x,z,y:y-.01})).toBe(true)
    expect(flightBlock({x,z,y:y+1.59})).toBe(false)
  }
})
