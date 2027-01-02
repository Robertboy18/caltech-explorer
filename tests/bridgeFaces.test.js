import { expect, test } from 'vitest'
import { lindeWest, lindeDeck } from '../src/world/linde/lindePortal'
import { bridgeTower } from '../src/world/bridge/bridgeEntrance'
import campus from '../public/data/campus.json'
import { inside } from '../src/gameplay/geo'

test('the low porch steps out in front of seven bays of three rows on the west', () => {
  const boxes = [],
    quads = []
  lindeWest(
    {
      box(...p) {
        boxes.push(p)
      },
      quad(...p) {
        quads.push(p)
      },
    },
    { base: 0.5, h: 12.3 },
  )
  const lights = quads.filter(([a, b]) => Math.abs(a[0] + 17.13) < 0.02 && b[2] - a[2] > 0.72)
  expect(lights).toHaveLength(20)
  const bays = new Map()
  for (const [a, b, c] of lights) {
    const z = Number(((a[2] + b[2]) / 2).toFixed(2))
    if (z === 146.16) expect(a[1]).toBeGreaterThanOrEqual(6.1)
    expect(c[1]).toBeGreaterThan(a[1] + 0.2)
    bays.set(z, (bays.get(z) ?? 0) + 1)
  }
  expect([...bays.values()]).toEqual([3, 3, 3, 2, 3, 3, 3])
  expect(
    boxes.some(
      ([x, y, z, w, h]) =>
        Math.abs(y + h / 2 - 6.1) < 0.001 && x < -17.5 && Math.abs(z - 146.19) < 0.01 && w > 1.55,
    ),
  ).toBe(true)
  const edge = lindeDeck(campus.buildings.find((b) => b.code === '037').p)
  expect(inside(edge, -18, 146.16)).toBe(false)
  expect(inside(edge, -17, 146.16)).toBe(true)
})

test('the Bridge tower goes above the office roof and the threshold starts above grade', () => {
  const planes = [],
    boxes = []
  bridgeTower(
    { base: -0.076, h: 13.2 },
    (...p) => planes.push(p),
    (...p) => boxes.push(p),
  )
  expect(boxes.some(([u, v, w, h]) => w > 5.97 && Math.abs(v + h / 2 - 0.076 - 15.79) < 0.01)).toBe(
    true,
  )
  expect(planes.filter((p) => p[1] > 12.8 && p[2] < 0.45)).toHaveLength(3)
  expect(planes.filter((p) => p[2] === 1.09 && Math.abs(p[1] - 0.076 - 0.18) < 0.001)).toHaveLength(
    2,
  )
})

test('the Bridge coping is one exposed face, and the threshold extends under the slope', () => {
  const boxes = []
  bridgeTower(
    { base: -0.076, h: 13.2 },
    () => {},
    (...p) => boxes.push(p),
  )
  const tops = boxes.filter(
    ([u, v, w, h, s, d]) => Math.abs(v + h / 2 - 0.076 - 15.79) < 0.001 && w > 5.73 && d > 4,
  )
  expect(tops).toHaveLength(1)
  expect(
    boxes.some(([u, v, w, h, s, d]) => w >= 3.15 && s + d / 2 >= 0.49 && v - h / 2 - 0.076 < -0.06),
  ).toBe(true)
})

test('the paired bracket lamps light up and the glazed leaves reflect the garden', async () => {
  const { isBulb } = await import('../src/engine/lighting')
  const { reflects } = await import('../src/materials/glazing')
  const lit = [],
    glass = []
  lindeWest(
    {
      box(...p) {
        if (isBulb(p[6])) lit.push(p)
      },
      quad(...p) {
        if (reflects(p[4])) glass.push(p)
      },
    },
    { base: 0.5, h: 12.3 },
  )
  expect(lit).toHaveLength(2)
  expect(glass.length).toBeGreaterThanOrEqual(24)
  const bulbs = []
  bridgeTower(
    { base: -0.076, h: 13.2 },
    () => {},
    (...p) => {
      if (isBulb(p[6])) bulbs.push(p)
    },
  )
  // Both glazed sections must glow on each of the two Bridge brackets.
  const caps = bulbs.filter(p => p[6] === '#e7c98f')
  expect(caps).toHaveLength(2)
  expect(bulbs).toHaveLength(4)
  for (const [i, u] of [.8, 5.2].entries()) {
    expect(caps[i][0]).toBeCloseTo(u,6)
    const feet = bulbs.filter(p => p[6] === '#d9bd82' && p[0] === caps[i][0])
    expect(feet).toHaveLength(1)
    expect(feet[0][1]).toBeLessThan(caps[i][1])
  }
})
