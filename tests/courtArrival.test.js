import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { historicFront } from '../src/world/dabney/historicFronts'
import { stepIndex } from '../src/gameplay/stairs'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'

const ground = grid.elevation
const gates = data.buildings.find((o) => o.code === '031')
const center = 36.23
const grade = ground(-47.06, center)

function eastFront() {
  const steps = stepIndex()
  steps.contacts = createContacts()
  const b = new Batch(steps)
  historicFront(b, { ...gates, h: 12.4, base: grade }, ...gates.p[12], ...gates.p[13], ground)
  return b
}

test('the Parsons-Gates catch basin stays in the planting bed below the existing sign', () => {
  const b = eastFront()
  const floor = ground(-43.3, center)
  const at = (x, z, bottom) => b.contacts.hits(x, z, 0.03, bottom, bottom + 0.1)
  expect(at(-43.29, center, floor + 0.03)).toBe(true)
  expect(at(-43.48, center, floor + 0.62)).toBe(true)
  expect(at(-43.48, center, grade + 1.18)).toBe(false)
  expect(at(-40.5, center, floor)).toBe(false)
  for (const s of [-1, 1]) {
    expect(at(-45.26, center + s * 4, floor)).toBe(false)
    expect(at(-43.29, center + s, floor)).toBe(false)
  }
})

test('both lips project from the wall below the east inscription', () => {
  const b = eastFront()
  const floor = ground(-43.3, center)
  let low = -Infinity, high = -Infinity, top = -Infinity
  for (let i = 0; i < b.count * 3; i += 3) {
    const x = b.p[i], y = b.p[i + 1], z = b.p[i + 2]
    // A thin vertical section on the lawn side of the sign and landing.
    if (Math.abs(z - center) > 0.04 || x < -43.53) continue
    if (y < floor + 0.15) low = Math.max(x, low)
    if (y > floor + 0.5) high = Math.max(x, high)
    top = Math.max(y, top)
  }
  expect(high).toBeGreaterThan(-43.4)
  expect(low - high).toBeGreaterThan(0.12)
  expect(top).toBeLessThan(grade + 1.32 - 0.35 / 2)
})

test('the carved balustrade and two bowls fit below the old stacked-cylinder budget', () => {
  const b = eastFront()
  const triangles = b.count / 3
  const kept = triangles - b.trim.reduce((sum, v, i) => sum + (i % 2 ? v : -v), 0) / 3
  // Original east edge had 32,668 triangles up close and 4,148 at distance.
  expect(triangles).toBeLessThan(24000)
  expect(kept).toBeLessThanOrEqual(4148)
})

test('the upper bowl and carved boss join the wall and share its contact', () => {
  // The east front is slightly rotated relative to the campus axes.
  const [x,z] = gates.p[12], [X,Z] = gates.p[13]
  const yaw = Math.atan2(z-Z,X-x), c = Math.cos(yaw), s = Math.sin(yaw)
  const b = eastFront(), floor = ground(-47.06 + 3.75*s, center + 3.75*c)
  const top = [], sides = []
  for (let i = 0; i < 3 * b.count; i += 3) {
    const ex = b.p[i] + 47.06, ez = b.p[i+2] - center
    const dx = ex*s + ez*c, dy = b.p[i+1] - floor, dz = Math.abs(ex*c - ez*s)
    if (dx < 3.4 || dx > 3.93 || dy < 0.53 || dy > 0.93) continue
    if (dz < 0.006 && dy > .91) top.push(dx)
    if (Math.abs(dz - 0.254)<.003 && Math.abs(dy-.664)<.006) sides.push(dx)
  }
  for (const seam of [top,sides]) {
    expect(seam.length).toBeGreaterThan(0)
    expect(Math.max(...seam)).toBeLessThanOrEqual(3.445)
  }
  expect(b.contacts.hits(-43.58, center, 0.01, floor + .89, floor + .94)).toBe(true)
})
