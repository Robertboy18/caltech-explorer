import { describe, expect, it } from 'vitest'
import { athenaeumGate } from '../src/world/athenaeum/athenaeumGate'
import { createContacts } from '../src/gameplay/contacts'
import { gateCheeks } from '../src/world/athenaeum/gateCheeks'
import { grid } from './terrainFixture'

// Centre lines fitted to the film, from each pier toward the street. The turn
// is the sign of the bend away from the path.
const cheeks = [
  {
    name: 'east',
    turn: 1,
    points: [
      [289.31, 0.46],
      [289.42, -0.64],
      [289.85, -1.65],
      [290.65, -2.3],
      [291.3, -2.47],
    ],
  },
  {
    name: 'west',
    turn: -1,
    points: [
      [285.11, 0.46],
      [284.96, -0.95],
      [284.65, -1.85],
      [284.05, -2.36],
    ],
  },
]
// Both ends of mapped path 386.
const path = [287.26, 287.29]
const flat = () => 0

const pier = []
athenaeumGate({ box: (...args) => pier.push(args) }, flat)
const stucco = pier[0][6],
  capstone = pier[1][6]

function build(ground = flat) {
  const quads = [],
    circles = [],
    contacts = createContacts()
  gateCheeks(
    {
      quad: (a, b, c, d, color) => quads.push({ corners: [a, b, c, d], color }),
      contacts: {
        circle(...args) {
          circles.push(args)
          contacts.circle(...args)
        },
        box() {
          throw new Error('The room baker takes no angled boxes here')
        },
      },
    },
    ground,
  )
  const [east, west] = [1, -1].map((side) => ({
    quads: quads.filter(({ corners }) => (corners[0][0] - 287.28) * side > 0),
    circles: circles.filter(([x]) => (x - 287.28) * side > 0),
  }))
  return { quads, circles, contacts, east, west }
}

const heights = (quads) => quads.flatMap(({ corners }) => corners.map(([, y]) => y))
const gap = ([x, z], [u, v]) => Math.hypot(x - u, z - v)
const colored = (quads, color) => quads.filter((quad) => quad.color === color)

function normal([a, b, c]) {
  const u = b.map((v, k) => v - a[k]),
    v = c.map((value, k) => value - a[k])
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const length = Math.hypot(...n)
  return n.map((value) => value / length)
}

// Edges used by only one quad, where a surface stays open.
function openEdges(quads) {
  const edges = new Map()
  for (const { corners } of quads)
    corners.forEach((a, i) => {
      const ends = [a, corners[(i + 1) % 4]]
      const key = ends
        .map((p) => p.map((v) => v.toFixed(6)).join())
        .sort()
        .join('|')
      edges.set(key, [...(edges.get(key) ?? []), ends])
    })
  return [...edges.values()].filter((uses) => uses.length === 1).map(([ends]) => ends)
}

describe('Athenaeum gate cheeks', () => {
  it('uses the pier finishes and stays within the quad budget', () => {
    const { quads } = build()
    expect(quads.length).toBeLessThanOrEqual(180)
    expect(new Set(quads.map(({ color }) => color))).toEqual(new Set([stucco, capstone]))
    for (const { corners } of quads) expect(corners.flat().every(Number.isFinite)).toBe(true)
  })

  it('draws without a contact index', () => {
    let count = 0
    gateCheeks({ quad: () => count++ }, flat)
    gateCheeks({ quad: () => count++, contacts: {} }, flat)
    expect(count).toBe(2 * build().quads.length)
  })

  it('caps both walls level at 1 m over sloping ground', () => {
    const { quads } = build((x, z) => 0.05 * (x - 287) - 0.04 * z)
    const coping = heights(colored(quads, capstone)),
      wall = heights(colored(quads, stucco))
    expect(Math.max(...coping)).toBeCloseTo(1, 6)
    expect(Math.min(...coping)).toBeCloseTo(0.92, 6)
    for (const y of coping) expect(Math.min(1 - y, y - 0.92)).toBeCloseTo(0, 6)
    // The wall laps into the coping without reaching its top.
    expect(Math.max(...wall)).toBeGreaterThan(0.92)
    expect(Math.max(...wall)).toBeLessThan(1)
  })

  it('founds the walls below the surveyed ground', () => {
    const { quads, circles } = build(grid.elevation)
    for (const { corners } of colored(quads, stucco))
      for (const [x, y, z] of corners)
        if (y < 0.92) expect(y).toBeLessThan(grid.elevation(x, z) - 0.2)
    for (const [x, z, , bottom] of circles) {
      expect(bottom).toBeLessThan(grid.elevation(x, z))
      expect(grid.elevation(x, z)).toBeLessThan(0.92)
    }
  })

  for (const { name, turn, points } of cheeks)
    describe(name, () => {
      it('passes through the fitted positions and ends at the last', () => {
        const { circles } = build()[name]
        for (const point of points)
          expect(Math.min(...circles.map((c) => gap(c, point)))).toBeLessThan(1e-6)
        expect(gap(circles[0], points[0])).toBeLessThan(1e-6)
        expect(gap(circles.at(-1), points.at(-1))).toBeLessThan(1e-6)
      })

      it('spaces the contacts closely at half the wall thickness', () => {
        const { circles } = build()[name]
        circles.forEach((circle, i) => {
          expect(circle[2]).toBeCloseTo(0.18, 6)
          expect(circle[4]).toBeCloseTo(1, 6)
          if (i) expect(gap(circle, circles[i - 1])).toBeLessThanOrEqual(0.17 + 1e-9)
        })
      })

      it('bends one way without a sharp corner', () => {
        const { circles } = build()[name]
        for (let i = 2; i < circles.length; i++) {
          const [[a, b], [c, d], [e, f]] = circles.slice(i - 2, i + 1)
          const cross = (c - a) * (f - d) - (d - b) * (e - c),
            dot = (c - a) * (e - c) + (d - b) * (f - d)
          const angle = Math.atan2(cross, dot) * turn
          expect(angle).toBeGreaterThan(-1e-6)
          expect(angle).toBeLessThan(Math.PI / 15)
        }
      })

      it('keeps a 0.36 m wall under a 40 mm overhang', () => {
        const { quads } = build()[name]
        for (const [color, width] of [
          [stucco, 0.36],
          [capstone, 0.44],
        ]) {
          // Only the free end spans the full thickness with a vertical face.
          const end = colored(quads, color).at(-1).corners
          expect(gap([end[0][0], end[0][2]], [end[1][0], end[1][2]])).toBeCloseTo(width, 6)
          expect((end[0][0] + end[1][0]) / 2).toBeCloseTo(points.at(-1)[0], 6)
          expect((end[0][2] + end[1][2]) / 2).toBeCloseTo(points.at(-1)[1], 6)
        }
      })

      it('leaves only the end inside the pier open', () => {
        const { quads } = build()[name]
        const [x, z] = points[0]
        const coping = openEdges(colored(quads, capstone))
        const wall = openEdges(colored(quads, stucco)).filter(
          ([a, b]) => gap([a[0], a[2]], [b[0], b[2]]) < 1e-6,
        )
        expect(coping).toHaveLength(4)
        expect(wall).toHaveLength(2)
        for (const [u, , v] of [...coping, ...wall].flat()) {
          expect(Math.abs(u - x)).toBeLessThan(0.26)
          expect(Math.abs(v - z)).toBeLessThan(0.26)
        }
      })

      it('faces every surface outward', () => {
        const { quads, circles } = build()[name]
        for (const { corners } of quads) {
          const n = normal(corners)
          const middle = [0, 1, 2].map((k) => corners.reduce((sum, p) => sum + p[k] / 4, 0))
          if (Math.abs(n[1]) > 0.5) {
            expect(n[1]).toBeCloseTo(middle[1] > 0.96 ? 1 : -1, 6)
            continue
          }
          const near = circles.reduce((a, b) =>
            gap(a, [middle[0], middle[2]]) < gap(b, [middle[0], middle[2]]) ? a : b,
          )
          const out = [middle[0] - near[0], middle[2] - near[1]]
          // The free end sits on the centre line, so compare it with the run.
          const [dx, dz] =
            Math.hypot(...out) > 0.1
              ? out
              : [near[0] - circles.at(-2)[0], near[1] - circles.at(-2)[1]]
          expect(n[0] * dx + n[2] * dz).toBeGreaterThan(0)
        }
      })
    })
})

describe('Athenaeum gate cheek movement', () => {
  for (const [name, ground] of [
    ['flat', flat],
    ['surveyed', grid.elevation],
  ])
    it(`leaves 1.67 m clear on both sides of the path over ${name} ground`, () => {
      const { quads, contacts } = build(ground)
      for (const x of path) {
        for (let i = 0; i <= 160; i++) {
          const z = 5 - i * 0.05,
            y = ground(x, z)
          expect(contacts.hits(x, z, 1.67, y + 0.1, y + 1.9)).toBe(false)
        }
        // Include the coping, which overhangs the contacts.
        for (const [u] of quads.flatMap(({ corners }) => corners))
          expect(Math.abs(u - x)).toBeGreaterThan(1.67)
      }
    })

  it('blocks a walker along each wall without blocking flight above', () => {
    const { contacts } = build()
    for (const { points } of cheeks)
      for (const [x, z] of points) {
        expect(contacts.hits(x, z, 0.1, 0.1, 1.9)).toBe(true)
        expect(contacts.hits(x, z, 0.35, 1.05, 2.9)).toBe(false)
      }
  })
})
