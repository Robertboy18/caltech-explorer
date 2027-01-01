import { describe, expect, it } from 'vitest'
import { broadGuards, broadLanding, broadLevel, landingPanes } from '../src/world/broad/broadLanding'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

const west = -217.15,
  toe = -213.56,
  east = -212.45,
  north = -250.06,
  wall = -247.4
const head = -215.11,
  side = -248.97,
  deck = 4.82
const radius = 0.3,
  stride = 0.45,
  tall = 1.7

function build() {
  const steps = stepIndex(),
    treads = [],
    boxes = []
  // The same surface as terrainFixture's builder: no quad and no contacts.
  broadLanding({
    steps,
    box: (...args) => boxes.push(args),
    cyl() {},
    tread(...args) {
      steps.add(...args)
      treads.push(args)
    },
  })
  return { steps, treads, boxes }
}
const { steps, treads, boxes } = build()

// Extents of a box, including one pitched about its long x axis.
function extent([x, y, z, w, h, d, , , pitch = 0]) {
  const c = Math.cos(pitch),
    s = Math.abs(Math.sin(pitch))
  const u = (w * c + h * s) / 2,
    v = (w * s + h * c) / 2
  return { x: x - u, X: x + u, y: y - v, Y: y + v, z: z - d / 2, Z: z + d / 2 }
}
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const hits = (x, z, feet, lift = 0) => steps.solids.hits(x, z, radius, feet + lift, feet + tall)

describe('Broad northwest stair landing', () => {
  it('climbs five even treads west to the landing', () => {
    const levels = [0, 1, 2, 3, 4].map((i) => broadLevel(toe - 0.31 * (i + 0.5), -248.2))
    levels.forEach((y, i) => expect(y).toBeCloseTo(4.14 + 0.17 * i, 6))
    expect(broadLevel(-216, -248)).toBe(deck)
    expect(broadLevel(-214, -249.5)).toBe(deck)
  })

  it('reports no level outside the plinth', () => {
    for (const [x, z] of [
      [west - 0.01, -249],
      [toe + 0.01, -248],
      [-215, north - 0.01],
      [-215, wall + 0.01],
      [-213, -249],
      [NaN, -249],
    ])
      expect(broadLevel(x, z)).toBeUndefined()
  })

  it('walks on the surface it draws', () => {
    for (const x of range(west + 0.013, toe - 0.013, 47))
      for (const z of range(north + 0.013, wall - 0.013, 31))
        expect(steps.height(x, z, -99)).toBeCloseTo(broadLevel(x, z), 6)
  })

  it('founds every tread below the grade and clears it on top', () => {
    const bottom = Math.max(...treads.map((t) => extent(t).y))
    // Inset the samples so rounding cannot place one off the plinth.
    for (const x of range(west + 0.001, toe - 0.001, 12))
      for (const z of range(north + 0.001, wall - 0.001, 9)) {
        const grade = grid.elevation(x, z)
        expect(grade).toBeGreaterThan(bottom)
        expect(grade).toBeLessThan(broadLevel(x, z))
      }
  })

  it('stays inside its footprint, off the wall and the walk-in', () => {
    const seam = 1e-6
    for (const part of [...treads, ...boxes, ...landingPanes]) {
      expect(part.slice(0, 6).every(Number.isFinite)).toBe(true)
      const e = extent(part)
      expect(e.x).toBeGreaterThanOrEqual(west - seam)
      expect(e.X).toBeLessThanOrEqual(toe + seam)
      expect(e.z).toBeGreaterThanOrEqual(north - seam)
      expect(e.Z).toBeLessThanOrEqual(wall + seam)
      expect(e.Y).toBeLessThanOrEqual(5.92 + seam)
    }
    for (const g of broadGuards) {
      expect(g.x - g.w / 2).toBeGreaterThanOrEqual(west - seam)
      expect(g.x + g.w / 2).toBeLessThanOrEqual(toe + seam)
      expect(g.z - g.d / 2).toBeGreaterThanOrEqual(north - seam)
      expect(g.z + g.d / 2).toBeLessThanOrEqual(wall + seam)
    }
  })

  it('caps the west and north rims with steel at 5.92', () => {
    const caps = boxes.map(extent).filter((e) => Math.abs(e.Y - 5.92) < 1e-6)
    const westCap = caps.find((e) => e.Z - e.z > 2.5)
    const northCap = caps.find((e) => e.X - e.x > 3.4)
    expect(westCap.X).toBeLessThan(west + 0.11)
    expect(northCap.Z).toBeLessThan(north + 0.11)
    // The glass stands clear of the deck and below the cap.
    for (const pane of landingPanes) {
      const e = extent(pane)
      expect(e.y).toBeGreaterThan(deck)
      expect(e.Y).toBeLessThan(5.9)
      expect(Math.min(e.X - e.x, e.Z - e.z)).toBeLessThan(0.03)
    }
  })

  it('pitches one rail down to the east and leaves the wall side bare', () => {
    const pitched = boxes.filter((b) => b[8])
    expect(pitched).toHaveLength(1)
    expect(pitched[0][8]).toBeLessThan(0)
    expect(pitched[0][2]).toBeCloseTo(side, 0)
    const bars = boxes.map(extent).filter((e) => e.X > head + 0.02 && e.Z > side + 0.1)
    expect(bars).toHaveLength(0)
  })

  it('leaves the walk-in, the flight and the whole landing open', () => {
    const route = [
      [-213, -250.6],
      [-213, -248.15],
      [-216.1, -248.15],
      [-216.1, -249.46],
      [-214.2, -249.46],
    ]
    let last
    for (let i = 1; i < route.length; i++) {
      const [x, z] = route[i - 1],
        [X, Z] = route[i]
      for (const t of range(0, 1, 60)) {
        const u = x + (X - x) * t,
          v = z + (Z - z) * t
        const y = broadLevel(u, v) ?? grid.elevation(u, v)
        expect(hits(u, v, y)).toBe(false)
        if (last !== undefined) expect(Math.abs(y - last)).toBeLessThan(0.4)
        last = y
      }
    }
    expect(last).toBe(deck)
    // The full width east of the toe is free of contacts.
    for (const z of range(north, wall, 12))
      expect(steps.solids.hits((toe + east) / 2, z, (east - toe) / 2 - 0.01, 3.7, 6)).toBe(false)
  })

  it('stops a walker at every drop from the deck', () => {
    const edges = [
      ...range(north, wall, 20).map((z) => [west, z]),
      ...range(west, toe, 20).map((x) => [x, north]),
      ...range(north, side, 10).map((z) => [toe, z]),
      ...range(head, toe, 20).map((x) => [x, side]),
    ]
    for (const [x, z] of edges) expect(hits(x, z, deck, stride)).toBe(true)
  })

  it('stops a walker on the grade at the faces of the block', () => {
    for (const z of range(north, wall, 20)) expect(hits(west - 0.2, z, 3.78, stride)).toBe(true)
    for (const x of range(west, toe, 20)) expect(hits(x, north - 0.2, 3.78, stride)).toBe(true)
    for (const z of range(north, side, 10)) expect(hits(toe + 0.2, z, 3.78, stride)).toBe(true)
  })

  it('registers exactly the exported guards and keeps a small budget', () => {
    const added = []
    broadLanding({
      steps: { solids: { box: (...args) => added.push(args) } },
      box() {},
      tread() {},
    })
    expect(added).toEqual(broadGuards.map((g) => [g.x, g.z, g.w, g.d, 0, g.bottom, g.top]))
    expect(treads).toHaveLength(7)
    // Twelve triangles a box, glass included.
    expect(12 * (treads.length + boxes.length + landingPanes.length)).toBeLessThanOrEqual(288)
  })
})

it('returns the steel guard along the exposed end of the deck', () => {
  const bar = boxes.map(extent).find((e) => e.x > toe - 0.1 && e.Z - e.z > 0.96)
  expect(bar).toBeDefined()
  expect(bar.Y).toBeCloseTo(5.92)
  expect(bar.Z).toBeCloseTo(side + 0.04, 1)
  expect(bar.z).toBeCloseTo(north + 0.075, 2)
})
