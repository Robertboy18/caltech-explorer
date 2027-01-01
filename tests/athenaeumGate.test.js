import { describe, expect, it } from 'vitest'
import { athenaeumGate } from '../src/world/athenaeum/athenaeumGate'
import { createContacts } from '../src/gameplay/contacts'
import { eastBarrier } from '../src/world/athenaeum/eastCourts'
import { frontageBarrier } from '../src/world/grounds/roadFronts'
import { grid } from './terrainFixture'

// Leaf centre lines, and the direction from each leaf toward the path.
const leaves = [
  [285.32, 1],
  [289.08, -1],
]
const piers = [285.11, 289.31]
// Both ends of mapped path 386.
const path = [287.26, 287.29]
const flat = () => 0

function build(ground = flat) {
  const boxes = [],
    solids = [],
    contacts = createContacts()
  athenaeumGate(
    {
      box(x, y, z, width, height, depth, color, yaw = 0) {
        boxes.push({ at: [x, y, z], size: [width, height, depth], color, yaw })
      },
      contacts: {
        ...contacts,
        box(...args) {
          solids.push(args)
          return contacts.box(...args)
        },
      },
    },
    ground,
  )
  return { boxes, solids, contacts }
}

const low = (box, k) => box.at[k] - box.size[k] / 2
const high = (box, k) => box.at[k] + box.size[k] / 2
const distinct = (boxes, k) => new Set(boxes.map((box) => box.at[k].toFixed(3))).size
const isStud = ({ size }) => Math.max(...size) < 0.07
const leafParts = (boxes, x) => boxes.filter((box) => Math.abs(box.at[0] - x) < 0.001)

describe('Athenaeum gate geometry', () => {
  it('stays within the box budget', () => {
    const { boxes, solids } = build()
    expect(boxes.length + solids.length).toBeLessThanOrEqual(72)
    for (const box of boxes) {
      expect([...box.at, ...box.size].every(Number.isFinite)).toBe(true)
      expect(Math.min(...box.size)).toBeGreaterThan(0)
      expect(box.yaw).toBe(0)
    }
  })

  it('hangs two open leaves from the piers, extending toward campus', () => {
    const { boxes } = build()
    for (const [x] of leaves) {
      const parts = leafParts(boxes, x)
      expect(Math.min(...parts.map((p) => low(p, 2)))).toBeCloseTo(0.68, 5)
      expect(Math.max(...parts.map((p) => high(p, 2)))).toBeCloseTo(2.45, 5)
      expect(Math.min(...parts.map((p) => low(p, 1)))).toBeCloseTo(0.055, 5)
      expect(Math.max(...parts.map((p) => high(p, 1)))).toBeCloseTo(2.555, 5)
      expect(Math.max(...parts.map((p) => p.size[0]))).toBeCloseTo(0.1, 5)
    }
    for (const x of piers) {
      const [pier, cap] = leafParts(boxes, x).sort((a, b) => a.at[1] - b.at[1])
      expect(pier.at[2]).toBeCloseTo(0.46, 5)
      expect(pier.size[0]).toBeCloseTo(0.54, 5)
      expect(pier.size[2]).toBeCloseTo(0.54, 5)
      expect(high(pier, 1)).toBeCloseTo(2.75, 5)
      expect(low(pier, 1)).toBeLessThan(0)
      // The hinge edge enters the pier just enough to close the joint.
      expect(high(pier, 2) - 0.68).toBeGreaterThan(0.02)
      expect(high(pier, 2) - 0.68).toBeLessThan(0.08)
      expect(cap.size[0]).toBeGreaterThan(pier.size[0])
      expect(low(cap, 1)).toBeLessThan(high(pier, 1))
      expect(high(cap, 1)).toBeGreaterThan(high(pier, 1))
    }
  })

  it('recesses three columns and three rows of planks on both faces', () => {
    const { boxes } = build()
    for (const [x] of leaves) {
      const parts = leafParts(boxes, x)
      const planks = parts.filter((p) => p.size[0] < 0.06)
      const frame = parts.filter((p) => p.size[0] >= 0.06)
      expect(planks).toHaveLength(9)
      expect(distinct(planks, 1)).toBe(3)
      expect(distinct(planks, 2)).toBe(3)
      // Centred on the leaf, so this depth is the reveal on either face.
      for (const plank of planks)
        for (const bar of frame) expect((bar.size[0] - plank.size[0]) / 2).toBeGreaterThan(0.012)
    }
  })

  it('puts the small studs only on the faces beside the path', () => {
    const { boxes } = build()
    const studs = boxes.filter(isStud)
    for (const [x, side] of leaves) {
      const own = studs.filter((stud) => Math.abs(stud.at[0] - x) < 0.1)
      expect(own).toHaveLength(12)
      for (const stud of own) {
        const reach = (stud.at[0] - x) * side + stud.size[0] / 2
        expect(reach).toBeGreaterThan(0.055)
        expect(reach).toBeLessThan(0.08)
        // Clear of the pier that holds the hinge edge.
        expect(low(stud, 2)).toBeGreaterThan(0.73)
      }
    }
    expect(studs).toHaveLength(24)
  })

  it('has no overlapping coplanar faces', () => {
    const { boxes } = build()
    const clashes = []
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        for (const k of [0, 1, 2]) {
          const shared = [0, 1, 2]
            .filter((axis) => axis !== k)
            .every(
              (axis) =>
                Math.min(high(a, axis), high(b, axis)) - Math.max(low(a, axis), low(b, axis)) >
                0.002,
            )
          if (shared && [low, high].some((face) => Math.abs(face(a, k) - face(b, k)) < 0.002))
            clashes.push([a, b, k])
        }
      }),
    )
    expect(clashes).toEqual([])
  })

  it('keeps the leaves level and above the surveyed ground', () => {
    const { solids } = build(grid.elevation)
    for (const [x] of leaves) {
      const [, z, , depth, , bottom, top] = solids.find(([a]) => Math.abs(a - x) < 0.001)
      const gaps = Array.from(
        { length: 9 },
        (_, i) => bottom - grid.elevation(x, z + (i / 8 - 0.5) * depth),
      )
      expect(Math.min(...gaps)).toBeGreaterThan(0.04)
      expect(Math.min(...gaps)).toBeLessThan(0.0551)
      expect(top - bottom).toBeCloseTo(2.5, 5)
    }
  })
})

describe('Athenaeum gate movement', () => {
  for (const [name, ground] of [
    ['flat', flat],
    ['surveyed', grid.elevation],
  ])
    it(`leaves 1.67 m clear on both sides of the path over ${name} ground`, () => {
      const { boxes, contacts } = build(ground)
      for (const x of path) {
        for (let i = 0; i <= 160; i++) {
          const z = 5 - i * 0.05,
            y = ground(x, z)
          expect(contacts.hits(x, z, 1.67, y + 0.1, y + 1.9)).toBe(false)
        }
        // Include the caps and studs, which have no contacts of their own.
        for (const box of boxes)
          expect(Math.abs(box.at[0] - x) - box.size[0] / 2).toBeGreaterThanOrEqual(1.67)
      }
    })

  it('joins the existing opening in the street walls', () => {
    for (const x of path)
      for (let i = 0; i <= 160; i++) {
        const z = 5 - i * 0.05
        expect(eastBarrier(x, z, 1, 0.9) || frontageBarrier(x, z, 1, 0.9)).toBe(false)
      }
  })

  it('lets a cycle circle between the open leaves', () => {
    const { contacts } = build()
    for (let i = 0; i < 96; i++) {
      const a = (i * Math.PI) / 48
      expect(
        contacts.hits(287.28 + 1.1 * Math.cos(a), 1.4 + 1.1 * Math.sin(a), 0.55, 0.1, 1.9),
      ).toBe(false)
    }
  })

  it('lets a walker turn around the free end of either leaf', () => {
    const { contacts } = build()
    for (const [x] of leaves)
      for (let i = 0; i <= 48; i++) {
        const a = (i * Math.PI) / 48
        expect(contacts.hits(x + 0.5 * Math.cos(a), 2.45 + 0.5 * Math.sin(a), 0.35, 0.1, 1.9)).toBe(
          false,
        )
      }
  })

  it('blocks the leaves and piers without blocking flight above them', () => {
    const { contacts } = build()
    const spots = [
      ...piers.map((x) => [x, 0.46]),
      ...leaves.flatMap(([x]) => [0.8, 1.5, 2.4].map((z) => [x, z])),
    ]
    for (const [x, z] of spots) {
      expect(contacts.hits(x, z, 0.1, 0.1, 1.9)).toBe(true)
      expect(contacts.hits(x, z, 0.35, 3, 4.8)).toBe(false)
    }
  })
})

it('both open leaves block flight and arrival without closing the mapped gate', async () => {
  const { arrivalBlock, flightBlock } = await import('../rooms/playfield')
  for (const x of [285.32, 289.08]) {
    const z = 1.62,
      y = grid.elevation(x, z)
    expect(arrivalBlock(x, z)).toBe(true)
    expect(flightBlock({ x, z, y: y + 2.25 })).toBe(true)
    expect(flightBlock({ x, z, y: y + 4 })).toBe(false)
  }
  for (let z = 0.1; z < 2.9; z += 0.1) {
    expect(arrivalBlock(287.26, z, true)).toBe(false)
    expect(flightBlock({ x: 287.26, z, y: grid.elevation(287.26, z) + 2.1 })).toBe(false)
  }
})
