import { expect, test } from 'vitest'
import { stepIndex, walkingSurface } from '../src/stairs'
import campus from '../public/data/campus.json'
import { placeBuilding } from '../src/foundations'
import { buildingIndex } from '../src/geo'
import { ride, passableStep } from '../src/motion'
import { obstruction } from '../src/navigation'
import { waterEdges } from '../src/water'
import { grid, survey } from './terrainFixture'
import { approaches } from '../src/wayfinding/approaches'
import { oliveEntries, firestoneFront } from '../src/oliveLabs'
import { streetGardens, powellMarker } from '../src/wilsonLabs'

const ground = grid.elevation
const at = buildingIndex(['050', '079'].map((code) => {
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
