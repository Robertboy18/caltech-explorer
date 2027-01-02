import { expect, test } from 'vitest'
import { admissions } from '../src/world/other/admissions'
import { kellogg } from '../src/world/other/quads'
import { approaches } from '../src/wayfinding/approaches'
import { grid } from './terrainFixture'
import { data } from './visitFixture'

const g = grid.elevation
function capture() {
  const parts = []
  return {
    box(x, y, z, w, h, d, c, a = 0) {
      parts.push({ x, y, z, w, h, d, c, a, lo: y - h / 2, hi: y + h / 2 })
    },
    cyl() {},
    quad() {},
    tread() {},
    parts,
  }
}

test('Kellogg north faces the mapped entrance between the piers and below the trim', () => {
  const b = capture(),
    lab = data.buildings.find((o) => o.code === '038')
  kellogg(b, lab, g)
  const north = b.parts.filter((p) => Math.abs(p.x - 6.04) < 0.6 && p.z > 127.22 && p.z < 127.71)
  const door = north.find((p) => p.w > 0.9 && p.h > 2 && p.h < 2.3)
  expect(door).toBeDefined()
  expect(door.x).toBeCloseTo(6.04, 1)
  expect(Math.abs(door.lo - g(6.04, 127.47))).toBeLessThan(0.05)
  for (const p of north) {
    expect(p.x - p.w / 2).toBeGreaterThan(5)
    expect(p.x + p.w / 2).toBeLessThan(9.02)
    expect(p.hi).toBeLessThan(lab.base + 4.07)
  }
  expect(approaches(lab)).toContainEqual(
    expect.objectContaining({
      name: 'North entrance',
      position: [6, 125.75],
      face: Math.PI,
      entry: true,
    }),
  )
})

test('both east leaves extend from grade through the bottom of the divided lights', () => {
  const b = capture(),
    lab = data.buildings.find((o) => o.code === '038')
  kellogg(b, lab, g)
  const panes = b.parts.filter((p) => p.z > 137.9 && p.z < 139.68 && p.c === '#242d32')
  expect(panes).toHaveLength(2)
  const sill = b.parts.find(
    (q) => Math.abs(q.z - 138.6) < 0.03 && q.x > 26.26 && q.w > 1.65 && q.h < 0.16 && q.hi < 0,
  )
  expect(sill).toBeDefined()
  for (const z of [137.83, 138.6, 139.37]) {
    expect(sill.lo).toBeLessThan(g(26.5, z))
    expect(sill.hi).toBeGreaterThanOrEqual(g(26.5, z))
  }
  for (const p of panes) {
    const panel = b.parts.find(
      (q) => Math.abs(q.z - p.z) < 0.02 && q.w > 0.7 && q.w < 0.9 && q.h > 2.4 && q.h < 2.78,
    )
    expect(panel).toBeDefined()
    expect(Math.abs(panel.lo - g(26.49, p.z))).toBeLessThan(0.065)
    expect(panel.hi).toBeGreaterThan(p.hi)
    expect(panel.x).toBeLessThan(p.x)
    expect(panel.lo).toBeLessThan(p.lo - 0.32)
  }
})

test('the Admissions approach turns toward the north face of the south wing', () => {
  const b = capture()
  admissions(b, g)
  const entrance = b.parts.filter((p) => p.c === '#597164' && p.h > 2 && p.x < 327)
  expect(entrance).toHaveLength(1)
  const [p] = entrance
  expect(p.x).toBeCloseTo(324.18, 1)
  expect(p.z).toBeLessThan(-176.67)
  expect(p.z).toBeGreaterThan(-176.94)
  expect(p.w).toBeGreaterThan(1)
  expect(p.d).toBeLessThan(0.1)
  expect(Math.abs(p.lo - g(p.x, p.z))).toBeLessThan(0.033)
  const sill = b.parts.find((q) => q.c === '#bcb5a8' && Math.abs(q.x - p.x) < 0.01)
  expect(sill).toBeDefined()
  for (const x of [sill.x - sill.w / 2, sill.x, sill.x + sill.w / 2]) {
    expect(sill.lo).toBeLessThanOrEqual(g(x, sill.z - sill.d / 2))
    expect(sill.hi).toBeGreaterThan(g(x, sill.z - sill.d / 2))
  }
  const [goal] = approaches({ code: '090' })
  expect(goal.face).toBeCloseTo(Math.PI)
  expect(goal.position[0]).toBeCloseTo(324.25, 1)
  expect(goal.position[1]).toBeCloseTo(-178.5, 1)
})
