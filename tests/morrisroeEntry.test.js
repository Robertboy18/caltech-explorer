import { describe, expect, it } from 'vitest'
import { morrisroe } from '../src/world/kit/plant'

const west = -230.15,
  base = -4.431,
  north = 462.49,
  seam = 494,
  south = 510
const yaw = -Math.PI / 2

function build() {
  const boxes = [],
    quads = []
  const b = {
    box: (x, y, z, w, h, d, color, turn) => boxes.push({ x, y, z, w, h, d, color, turn }),
    quad: (...args) => quads.push({ points: args.slice(0, 4), color: args[4] }),
    vertex: () => {},
  }
  morrisroe(b, { bounds: [west, north, -210, south], base, h: 9.4 })
  return { boxes, quads }
}

// Ground-storey boxes on the taller wing's west face.
const ground = build().boxes.filter((p) => p.turn === yaw && p.z < seam && p.y + p.h / 2 <= -2.37)
const span = (p) => [p.z - p.w / 2, p.z + p.w / 2]

describe('Morrisroe Wilson entry', () => {
  it('stays shallow, reaches below grade and leaves no slab outboard', () => {
    for (const p of ground) {
      expect(p.x - p.d / 2).toBeGreaterThanOrEqual(west - 0.181)
      expect(p.x + p.d / 2).toBeLessThanOrEqual(west + 0.001)
    }
    expect(Math.min(...ground.map((p) => p.y - p.h / 2))).toBeCloseTo(-5.36)
  })

  it('closes the gap up to the folded skin with a full-length fascia', () => {
    const fascia = ground.find((p) => p.w > 31)
    expect(fascia.y - fascia.h / 2).toBeCloseTo(-2.82)
    expect(fascia.y + fascia.h / 2).toBeGreaterThanOrEqual(base + 2.03)
  })

  it('lays rounded fieldstone only at the north end', () => {
    const stones = build().quads.filter((q) => ['#c2a57f', '#b39673', '#cdb38e'].includes(q.color))
    expect(stones.length).toBeGreaterThan(0)
    for (const [x, y, z] of stones.flatMap((q) => q.points)) {
      expect(z).toBeGreaterThanOrEqual(462.52)
      expect(z).toBeLessThanOrEqual(466.1)
      expect(x).toBeGreaterThanOrEqual(west - 0.18)
      expect(y).toBeLessThanOrEqual(-2.82)
    }
  })

  it('glazes south of the door at irregular 1.2 to 1.55 m spacing', () => {
    const posts = ground
      .filter((p) => p.color === '#2a2f31' && Math.abs(p.h - 1.2) < 1e-6 && p.z > 472.08)
      .map((p) => p.z)
      .sort((a, c) => a - c)
    const gaps = posts.map((z, i) => z - (i ? posts[i - 1] : 472.08))
    for (const gap of gaps) {
      expect(gap).toBeGreaterThanOrEqual(1.2)
      expect(gap).toBeLessThanOrEqual(1.55)
    }
    expect(new Set(gaps.map((gap) => gap.toFixed(2))).size).toBeGreaterThan(1)
  })

  it('fits two .94 m leaves with kick rails in the aperture', () => {
    const rails = ground.filter((p) => p.color === '#8b8d8a')
    expect(rails).toHaveLength(2)
    for (const rail of rails) expect(rail.w).toBeCloseTo(0.94)
    expect(span(rails[0])[0]).toBeCloseTo(470.15)
    expect(span(rails[1])[1]).toBeLessThanOrEqual(472.08)
    expect(ground.filter((p) => p.color === '#b9bbb7')).toHaveLength(2)
  })

  it('drops the masonry piers here but keeps them elsewhere', () => {
    expect(ground.some((p) => p.color === '#a38b71')).toBe(false)
    expect(build().boxes.some((p) => p.color === '#a38b71' && p.turn !== yaw)).toBe(true)
  })

  it('leaves the lower wing west face generic', () => {
    const sill = build().boxes.find(
      (p) => p.turn === yaw && p.z > seam + 1 && p.color === '#423b37',
    )
    expect(sill.y).toBeCloseTo(base + 1.04)
    expect(sill.h).toBeCloseTo(2.1)
    expect(sill.w).toBeCloseTo(south - seam - 0.32)
  })
})

it('ties both grips to their own door glass at top and bottom', () => {
  const grips = ground.filter((p) => p.color === '#b9bbb7')
  expect(grips).toHaveLength(2)
  for (const g of grips) {
    const brackets = ground.filter(
      (p) =>
        Math.abs(p.z - g.z) < 0.002 &&
        p !== g &&
        p.x + p.d / 2 >= west - 0.11 &&
        p.x - p.d / 2 <= g.x + g.d / 2 &&
        p.h < 0.1,
    )
    expect(brackets).toHaveLength(2)
    expect(brackets[0].y).toBeLessThan(g.y)
    expect(brackets[1].y).toBeGreaterThan(g.y)
  }
})

it('plants the triangular island while leaving the Y-shaped path through to the door', async () => {
  const { morrisroeBed, morrisroeTree } = await import('../src/world/kit/plant')
  const { createContacts } = await import('../src/gameplay/contacts')
  const { grid } = await import('./terrainFixture')
  const g = grid.elevation,
    contacts = createContacts(),
    blocks = [],
    trees = []
  morrisroeBed({ box: (...p) => blocks.push(p), contacts }, g)
  morrisroeTree(trees, () => {})
  const { axle, tyreRadius } = await import('../src/gameplay/motion')
  // Reference centre, within the measured uncertainty. The rear tyre
  // clears a 43 cm trunk when mounting to face the threshold.
  expect(Math.hypot(trees[0][0] + 236.43, trees[0][1] - 471.6)).toBeLessThan(0.6)
  expect(Math.hypot(trees[0][0] + 235.2 + axle, trees[0][1] - 471.25)).toBeGreaterThan(
    0.43 + tyreRadius,
  )
  expect(trees[0][3]).toBeCloseTo(10.52)
  expect(blocks.length).toBeGreaterThan(5)
  for (const [x, z] of [
    [-231, 467.77],
    [-231, 473.89],
    [-235.1, 466.2],
    [-235.1, 476.02],
  ]) {
    expect(contacts.hits(x, z, 0.12, g(x, z), g(x, z) + 0.14)).toBe(true)
  }
  for (const path of [
    [
      [-238, 458],
      [-238, 468],
      [-236, 468],
      [-234, 470],
      [-232.25, 471.25],
    ],
    [
      [-238, 482],
      [-238, 475],
      [-236, 474.5],
      [-234, 472.8],
      [-232.25, 471.25],
    ],
    [
      [-238, 469],
      [-235, 471],
      [-232.25, 471.25],
    ],
  ])
    for (let i = 1; i < path.length; i++)
      for (let j = 0; j <= 80; j++) {
        const [x, z] = path[i].map((u, a) => path[i - 1][a] + (j / 80) * (u - path[i - 1][a]))
        expect(contacts.hits(x, z, 0.43, g(x, z), g(x, z) + 2.1)).toBe(false)
        expect(Math.hypot(x - trees[0][0], z - trees[0][1])).toBeGreaterThan(0.81)
      }
})

it('meets the pavement evenly from the fixed panel through the second leaf', async () => {
  const { grid } = await import('./terrainFixture')
  for (let x = -232.25; x <= -230.15; x += 0.15)
    for (let z = 469.34; z < 472.09; z += 0.1) expect(grid.elevation(x, z)).toBeCloseTo(-5.11, 2)
})
