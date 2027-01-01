import { describe, expect, it } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { tolmanShades } from '../src/world/tolman/tolmanShades'

// The surveyed range across the court, 4.98 to 5.054, as a gentle fall north.
const ground = (x, z) => 5.02 + 0.01 * (z + 226)
const X = -95.58,
  Z = -224.44,
  BASE = -222.89
const folded = [
  [-95.58, -228.06, 0.33],
  [-91.57, -228.95, 0.29],
]

// Triangle counts follow Batch: a 24-sided cylinder has 48 side faces
// and another 48 in its two caps.
function draw() {
  const b = {
    boxes: [],
    cyls: [],
    faces: [],
    loose: [],
    contacts: createContacts(),
    box(...a) {
      this.boxes.push(a)
    },
    cyl(...a) {
      this.cyls.push(a)
    },
    quad(p, q, r, s) {
      this.faces.push([p, q, r], [p, r, s])
    },
    vertex(x, y, z) {
      this.loose.push([x, y, z])
    },
  }
  tolmanShades(b, ground)
  expect(b.loose.length % 3).toBe(0)
  for (let i = 0; i < b.loose.length; i += 3) b.faces.push(b.loose.slice(i, i + 3))
  return b
}
const near = (b, x, z, reach) =>
  b.faces.filter((f) => f.every((p) => Math.hypot(p[0] - x, p[2] - z) < reach))
const highest = Math.max(...[-1.5, 1.5].map((d) => ground(X, Z + d)))

describe('Tolman court shades', () => {
  it('stands three umbrellas on the surveyed positions with sunk feet', () => {
    const b = draw()
    expect(b.cyls).toHaveLength(3)
    for (const [x, z] of [[X, BASE], ...folded]) {
      const foot = b.cyls.find((c) => Math.hypot(c[0] - x, c[2] - z) < 0.001)
      expect(foot).toBeDefined()
      expect(foot[1] - foot[4] / 2).toBeLessThanOrEqual(ground(x, z) - 0.08)
      expect(foot[1] + foot[4] / 2).toBeGreaterThan(ground(x, z) + 0.04)
      const pole = b.boxes.find(
        (a) => Math.hypot(a[0] - x, a[2] - z) < 0.001 && a[1] - a[4] / 2 <= ground(x, z) - 0.08,
      )
      expect(pole).toBeDefined()
    }
    expect(b.cyls.find((c) => c[2] === BASE)[3]).toBeCloseTo(0.415)
  })

  it('stays inside the triangle budget', () => {
    const b = draw()
    expect(b.boxes.length * 12 + b.cyls.length * 96 + b.faces.length).toBeLessThan(750)
  })

  it('opens a 3 m square with headroom beneath every part', () => {
    const b = draw()
    const points = near(b, X, Z, 2.2).flat()
    expect(near(b, X, Z, 2.2)).toHaveLength(4)
    for (const [k, mid] of [
      [0, X],
      [2, Z],
    ]) {
      expect(Math.min(...points.map((p) => p[k]))).toBeCloseTo(mid - 1.5)
      expect(Math.max(...points.map((p) => p[k]))).toBeCloseTo(mid + 1.5)
    }
    for (const p of points) expect(p[1]).toBeGreaterThanOrEqual(highest + 2.24)
    // Ribs, hub and arm. Their tilted ends are the lowest corners.
    const overhead = b.boxes.filter((a) => Math.hypot(a[0] - X, a[2] - Z) < 1.5)
    expect(overhead.length).toBeGreaterThan(0)
    for (const [, y, , w, h, , , , tilt = 0] of overhead)
      expect(y - (Math.abs(Math.sin(tilt)) * w) / 2 - h / 2).toBeGreaterThanOrEqual(highest + 2.24)
  })

  it('shares the fabric plane with flight, above and below the shade', () => {
    const b = draw()
    const hits = (x, z, low, high, r = 0.2) =>
      b.contacts.hits(x, z, r, highest + low, highest + high)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const x = X + s * 1.3,
          z = Z + t * 1.3
        expect(hits(x, z, 0, 2.24)).toBe(false)
        expect(hits(x, z, 2.3, 2.5)).toBe(true)
        expect(hits(x, z, 2.6, 3)).toBe(false)
        expect(hits(X + s * 1.9, Z + t * 1.9, 2.3, 2.5)).toBe(false)
      }
    expect(hits(X, Z, 0, 2.24)).toBe(false)
    expect(hits(X, Z, 2.6, 2.75)).toBe(true)
  })

  it('blocks the southern base and mast, and the arm only overhead', () => {
    const { contacts } = draw()
    const y = ground(X, BASE)
    expect(contacts.hits(X + 0.5, BASE, 0.2, y, y + 0.06)).toBe(true)
    expect(contacts.hits(X + 0.5, BASE, 0.2, y + 0.2, y + 1.8)).toBe(false)
    expect(contacts.hits(X, BASE, 0.2, y + 0.2, y + 1.8)).toBe(true)
    expect(contacts.hits(X, -223.5, 0.1, y + 2.8, y + 2.9)).toBe(true)
    expect(contacts.hits(X + 1.2, -223.5, 0.1, y + 2.8, y + 2.9)).toBe(false)
    expect(contacts.hits(X, -223.8, 0.2, y, y + 2.2)).toBe(false)
  })

  it.each(folded)('folds the shade at %f, %f to its surveyed size', (x, z, radius) => {
    const b = draw(),
      y = ground(x, z)
    const faces = near(b, x, z, 0.5),
      points = faces.flat()
    const reach = points.map((p) => Math.hypot(p[0] - x, p[2] - z))
    expect(Math.max(...reach)).toBeCloseTo(radius)
    expect(Math.max(...points.map((p) => p[1])) - y).toBeCloseTo(2.58)

    // Each edge joins two faces, except around the open hem.
    const name = (p) => p.map((v) => v.toFixed(5)).join()
    const edges = new Map()
    for (const f of faces)
      for (let i = 0; i < 3; i++) {
        const id = [name(f[i]), name(f[(i + 1) % 3])].sort().join('|')
        edges.set(id, [...(edges.get(id) ?? []), f[i][1]])
      }
    const hem = Math.min(...points.map((p) => p[1]))
    for (const used of edges.values()) {
      if (used.length === 1) expect(used[0]).toBeCloseTo(hem)
      else expect(used).toHaveLength(2)
    }
    // Ridges and valleys alternate around that hem.
    const ring = points
      .filter((p) => Math.abs(p[1] - hem) < 1e-6)
      .map((p) => Math.hypot(p[0] - x, p[2] - z))
    expect(Math.min(...ring)).toBeLessThan(Math.max(...ring) * 0.8)

    expect(b.contacts.hits(x + radius, z, 0.1, y + 1, y + 1.8)).toBe(true)
    expect(b.contacts.hits(x, z, 0.1, y + 0.2, y + 0.7)).toBe(true)
    expect(b.contacts.hits(x, z, 0.2, y + 2.62, y + 3)).toBe(false)
    expect(b.contacts.hits(x + radius + 0.3, z, 0.2, y, y + 1.8)).toBe(false)
  })
})
