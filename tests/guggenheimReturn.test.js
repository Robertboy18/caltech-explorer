import { expect, test } from 'vitest'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'
import { firestoneFront } from '../src/world/galcit/oliveLabs'

const ground = grid.elevation
const y = ground(102, 109.2)

function record() {
  const steps = stepIndex(), boxes = []
  const b = {
    steps, shape() {}, cyl() {}, quad() {}, tread() {},
    box: (x, v, z, w, h, d, color) => boxes.push({
      x, z, w, color,
      left: x - w / 2, right: x + w / 2, bottom: v - h / 2, top: v + h / 2,
      north: z - d / 2, south: z + d / 2,
    }),
  }
  firestoneFront(b, ground, () => ({ material: {} }))
  return { steps, cheek: boxes.filter((o) => o.x < 103 && o.z < 112) }
}

test('the Guggenheim cheek is low, capped and held to the edge of the drive', () => {
  const { cheek } = record()
  expect(Math.min(...cheek.map((o) => o.left))).toBeCloseTo(101.45)
  expect(Math.max(...cheek.map((o) => o.right))).toBeLessThan(102.94)
  expect(Math.min(...cheek.map((o) => o.north))).toBeCloseTo(109.08)
  expect(Math.max(...cheek.map((o) => o.south))).toBeCloseTo(111.65)
  const lid = cheek.find((o) => Math.abs(o.top - y - .94) < .001)
  expect(lid.north).toBeCloseTo(109.08)
  for (const o of cheek.filter((part) => part !== lid)) {
    expect(o.north).toBeGreaterThan(lid.north + .02)
    expect(o.top).toBeLessThanOrEqual(lid.bottom + .001)
  }
})

test('four wide louvres sit on the north face over a deeper dark cavity', () => {
  const { cheek } = record()
  const slats = cheek.filter((o) => o.color === '#b5aa9c')
  expect(slats).toHaveLength(4)
  const cavity = cheek.find((o) => o.color === '#29272a')
  for (const slat of slats) {
    expect(slat.w).toBeGreaterThan(1)
    expect(slat.north).toBeLessThan(cavity.north - .03)
    expect(slat.bottom).toBeGreaterThan(cavity.bottom)
    expect(slat.top).toBeLessThan(cavity.top)
  }
})

test('the Guggenheim cheek collides without widening into the drive', () => {
  const { steps } = record()
  const hit = (x, z, v) => steps.solids.hits(x, z, 0, v, v + .01)
  for (const [x, z] of [[101.5, 109.12], [102.85, 109.12], [102.2, 111.6]]) {
    expect(hit(x, z, y + .5)).toBe(true)
  }
  expect(hit(102.2, 110.3, y + .96)).toBe(false)
  expect(hit(102.96, 110.3, y + .5)).toBe(false)
  expect(hit(102.2, 109.02, y + .5)).toBe(false)
})
