import { expect, test } from 'vitest'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import campus from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { ride, passableStep } from '../src/gameplay/motion'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'
import { approaches } from '../src/wayfinding/approaches'
import { oliveEntries, firestoneFront } from '../src/world/galcit/oliveLabs'
import { streetGardens, powellMarker } from '../src/world/wilson/wilsonLabs'

const ground = grid.elevation
const at = buildingIndex(['045', '050', '079'].map((code) => {
  const o = structuredClone(campus.buildings.find((b) => b.code === code))
  placeBuilding(o, ground)
  return o
}))
const wet = waterEdges(campus)
function record() {
  const steps = stepIndex(), words = []
  const b = {
    steps, box() {}, shape() {}, cyl() {}, quad() {},
    tread: (...args) => steps.add(...args),
  }
  const label = (x, z, h, w, text, yaw) => {
    words.push({ x: x + .081 * Math.sin(yaw), z: z + .081 * Math.cos(yaw), y: ground(x, z) + h, w, text, yaw })
    return { material: {} }
  }
  oliveEntries(b, ground)
  streetGardens(b, ground)
  firestoneFront(b, ground, label)
  powellMarker(b, ground, label)
  const surface = walkingSurface(survey, ground, steps)
  function hit(x, z, pad = .33, y = surface(x, z)) {
    return steps.solids.hits(x, z, pad, y + .07, y + 1.81)
  }
  return { words, surface, hit, steps }
}

test('Firestone and Powell-Booth include the filmed approaches as alternatives', () => {
  for (const [code, prior, added, name] of [
    ['050', [151, 114.25], [115.5, 105.75], 'North entrance'],
    ['079', [99.25, -73.5], [99.75, -28.25], 'South entrance'],
  ]) {
    const goals = approaches({ code })
    expect(goals[0].position).toEqual(prior)
    expect(goals).toContainEqual(expect.objectContaining({ name, position: added, entry: true }))
  }
})

test('the Firestone lintel lettering clears the new face and sits within its height', () => {
  const labels = record().words.filter((w) => w.yaw === Math.PI)
  const top = ground(115.49, 109.26) + 4.42
  expect(labels.map((w) => w.text)).toEqual(['FIRESTONE FLIGHT SCIENCES', 'LABORATORY'])
  for (const word of labels) {
    expect(word.z).toBeLessThan(109.256 - 1.32)
    expect(word.z).toBeGreaterThan(109.256 - 1.39)
    expect(word.y).toBeLessThan(top - .16)
    expect(word.y).toBeGreaterThan(top - .82)
  }
})

test('both approaches stay open between the physical side walls', () => {
  const { hit, surface, steps } = record()
  for (const x of [113.11, 117.87]) expect(hit(x, 108.45)).toBe(true)
  expect(hit(115.49, 108.51, .2, ground(115.49, 109.26) + 3.6)).toBe(true)
  expect(hit(112.16, 108.88)).toBe(true)
  expect(hit(119.72, 107.68)).toBe(true)
  for (const [x, start, end] of [[115.49, 105.75, 108.2], [99.65, -28.25, -33], [103.07, -28.25, -33]]) {
    let before = surface(x, start)
    for (let i = 0; i <= 60; i++) {
      const z = start + (end - start) * i / 60
      expect(hit(x, z, .53)).toBe(false)
      expect(steps.blocked(x, z, .53)).toBe(false)
      const h = surface(x, z)
      expect(obstruction(at, wet, surface, x, z, undefined, false)).toBeFalsy()
      expect(passableStep(before, h) && passableStep(h, before)).toBe(true)
      expect(h).toBeGreaterThanOrEqual(before - .02)
      before = h
    }
  }
})

test('the separate Powell-Booth marker faces the approach and cannot be ridden through', () => {
  const { words, hit } = record()
  const marker = words.find(({ text }) => text === 'POWELL–BOOTH LABORATORY')
  expect(marker.x).toBeLessThan(94)
  expect(marker.yaw).toBe(0)
  expect(marker.w).toBeGreaterThan(5)
  expect(hit(marker.x, marker.z - .15)).toBe(true)
  expect(hit(marker.x, marker.z + .94)).toBe(false)
})

test('the front and rear wheels can cross every lab riser in both directions', () => {
  const { surface } = record()
  const blocked = (x, z, wheel) => obstruction(at, wet, surface, x, z, undefined, !wheel, wheel)
  for (const [cx, start, end] of [[115.49, 105.75, 108.2], [99.65, -28.25, -33], [103.07, -28.25, -33]]) {
    for (const shift of [-.65, -.33, 0, .02, .33, .65]) {
      const p = { x: cx + shift, z: start, yaw: start < end ? Math.PI : 0 }
      const d = Math.abs(end - start)
      expect(ride(p, 0, d, surface, blocked), JSON.stringify(p)).toBe(true)
      expect(p.z).toBeCloseTo(end)
      expect(ride(p, 0, -d, surface, blocked)).toBe(true)
      expect(p.z).toBeCloseTo(start)
    }
  }
})

test('the bridge clears riders, with an open forecourt and a screened upper storey', () => {
  const { surface, hit } = record()
  const flight = (z, eye) => Boolean(flightBlocked(at, wet, surface, 107.48, z, eye))
  expect(flight(111, 6)).toBe(false)
  expect(flight(117, 1.7)).toBe(false)
  expect(flight(117, 2.3)).toBe(true)
  expect(flight(117, 11.7)).toBe(true)
  expect(flight(117, 12.4)).toBe(false)
  expect(flight(113.26, 12.4)).toBe(true)
  expect(flight(117, 13.2)).toBe(false)
  expect(flight(121.52, 6)).toBe(false)
  for (const x of [103.29, 105.5, 109.45, 111.18]) expect(hit(x, 113.53)).toBe(true)
  for (const z of [110.72, 114.3, 118, 120.72]) {
    expect(hit(111.92, z)).toBe(true)
    expect(hit(111.14, z)).toBe(false)
  }
  const blocked = (x, z, wheel) => obstruction(at, wet, surface, x, z, undefined, !wheel, wheel)
  for (const x of [106.3, 107.48, 108.7]) {
    const p = { x, z: 106, yaw: Math.PI }
    expect(ride(p, 0, 19, surface, blocked)).toBe(true)
    expect(p.z).toBeCloseTo(125)
    expect(ride(p, 0, -19, surface, blocked)).toBe(true)
    expect(p.z).toBeCloseTo(106)
  }
})

test('the recessed bridge masks distant labels and its caps exclude the camera', () => {
  const { surface, steps } = record()
  const blocks = y => steps.solids.blocksView({ x: 107, y, z: 123 }, { x: 107, y, z: 100 })
  expect(blocks(5)).toBe(true)
  expect(blocks(1.73)).toBe(false)
  expect(blocks(13)).toBe(false)
  for (const [z, y] of [[113.14, 2.49], [121.14, 2.49], [113.12, 11.92], [121.15, 11.92]]) {
    expect(flightBlocked(at, wet, surface, 107, z, y)).toBeTruthy()
    expect(steps.solids.hits(107, z, 0, y, y + .01)).toBe(true)
  }
})
