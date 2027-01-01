import { expect, test } from 'vitest'
import { diningCourt } from '../src/world/grounds/plazas'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

const height = grid.elevation
const X = 137.48,
  Z = 17.76,
  YAW = -0.423

// Record the unit's parts in its own frame: u across, v along the lid.
function sortingUnit() {
  const emblem = [],
    boxes = [],
    cyls = [],
    contacts = []
  const c = Math.cos(YAW),
    s = Math.sin(YAW),
    y = height(X, Z)
  const local = (x, h, z) => ({
    u: c * (x - X) - s * (z - Z),
    v: s * (x - X) + c * (z - Z),
    h: h - y,
  })
  const near = (x, z) => Math.hypot(x - X, z - Z) < 0.9
  const steps = stepIndex()
  diningCourt(
    {
      steps,
      tread: steps.add,
      contacts: {
        box: (...args) => near(args[0], args[1]) && contacts.push(args),
        circle() {},
        wall() {},
      },
      box: (x, h, z, w, t, d, color, yaw) =>
        near(x, z) && boxes.push({ ...local(x, h, z), w, t, d, color, yaw }),
      cyl: (x, h, z, r, t, color) => near(x, z) && cyls.push({ ...local(x, h, z), r, t, color }),
      quad(a, b, c, d) {
        const q = [a, b, c, d].map((p) => local(...p))
        if (
          q.every(
            (p) => p.u > 0.288 && p.u < 0.31 && Math.abs(p.v) < 0.22 && p.h > 0.23 && p.h < 0.71,
          )
        )
          emblem.push(q)
      },
      shape() {},
    },
    height,
  )
  return { boxes, cyls, contacts, y, emblem }
}

const top = (part) => part.h + part.t / 2

test('the Browne sorting lid has a center slot between two rimmed round openings', () => {
  const { boxes, cyls } = sortingUnit()

  expect(boxes).toHaveLength(1)
  const [slot] = boxes
  expect(slot.u).toBeCloseTo(0)
  expect(slot.v).toBeCloseTo(0)
  expect(slot.w).toBeCloseTo(0.11)
  expect(slot.d).toBeCloseTo(0.28)
  expect(slot.yaw).toBeCloseTo(YAW)
  expect(top(slot)).toBeGreaterThan(0.81)

  expect(cyls).toHaveLength(4)
  const openings = [-1, 1].map((side) =>
    cyls.filter((p) => Math.sign(p.v) === side).sort((a, b) => b.r - a.r),
  )
  for (const [i, [rim, hole]] of openings.entries()) {
    for (const part of [rim, hole]) {
      expect(part.u).toBeCloseTo(0)
      expect(part.v).toBeCloseTo(i ? 0.46 : -0.46)
    }
    expect(rim.r).toBeCloseTo(0.12)
    expect(hole.r).toBeLessThan(rim.r - 0.015)
    // Separate faces keep the hole from flickering against its rim.
    expect(top(rim)).toBeGreaterThan(0.81)
    expect(top(hole) - top(rim)).toBeGreaterThanOrEqual(0.002)
  }
  const [[north], [south]] = openings
  const channels = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const [r, g, b] = channels(north.color)
  expect(g).toBeGreaterThan(r + 20)
  expect(g).toBeGreaterThan(b + 20)
  expect(Math.max(...channels(south.color))).toBeLessThan(80)
})

test('the sorting unit keeps its contact volume', () => {
  const { contacts, y } = sortingUnit()
  // The neighbouring planter curb also has contacts within reach.
  expect(contacts).toContainEqual([X, Z, 0.58, 1.59, YAW, y - 0.1, y + 0.86])
})

test('the cast recycling mark faces the walking line below the slot', () => {
  const { emblem } = sortingUnit()
  expect(emblem.length).toBeGreaterThan(12)
  expect(emblem.length).toBeLessThan(40)
  // Batch.corners splits on AC. Retain two real triangles even for
  // the small triangular tips, which have a midpoint along the base.
  for (const [a, b, c, d] of emblem)
    for (const [p, q] of [
      [b, c],
      [c, d],
    ]) {
      const area = (p.v - a.v) * (q.h - a.h) - (p.h - a.h) * (q.v - a.v)
      expect(Math.abs(area)).toBeGreaterThan(1e-6)
    }
  const v = emblem.flat().map((p) => p.v)
  expect(Math.max(...v) - Math.min(...v)).toBeCloseTo(0.34, 2)
})
