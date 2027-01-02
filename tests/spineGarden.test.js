import { describe, expect, it } from 'vitest'
import { spineGarden } from '../src/world/grounds/spineGarden'

const ground = (x, z) => 2 + 0.01 * x - 0.02 * z

const lines = [
  [-42.15, 136.68, -42.15, 143.56],
  [-42.15, 143.58, -38.05, 143.58],
  [-42.1, 136.2, -23.2, 136.2],
  [-26.6, 137.25, -26.6, 143.62],
  [-26.6, 143.67, -23.14, 143.67],
]

function build() {
  const calls = { shape: [], box: [], cyl: [], contacts: [] }
  const b = {
    shape: (...args) => calls.shape.push(args),
    box: (...args) => calls.box.push(args),
    cyl: (...args) => calls.cyl.push(args),
    contacts: { box: (...args) => calls.contacts.push(args) },
    steps: { shrubs: [] },
  }
  spineGarden(b, ground)
  return { calls, shrubs: b.steps.shrubs }
}

// World-space vertices of one clump, turned about the vertical axis.
function vertices([geo, x, y, z, sx, sy, sz, , yaw]) {
  const p = geo.getAttribute('position'),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  return Array.from({ length: p.count }, (_, i) => {
    const u = p.getX(i) * sx,
      v = p.getZ(i) * sz
    return [x + u * c + v * s, y + p.getY(i) * sy, z - u * s + v * c]
  })
}

// Every centreline is north-south or east-west.
function within([x, , z], [a, c, A, C], side, end) {
  const alongX = c === C
  const across = alongX ? Math.abs(z - c) : Math.abs(x - a)
  const t = alongX ? x : z,
    from = alongX ? a : c,
    to = alongX ? A : C
  return across <= side && t >= from - end && t <= to + end
}

describe('spineGarden', () => {
  it('keeps every hedge vertex beside a surveyed line', () => {
    const { calls } = build()
    for (const clump of calls.shape)
      for (const v of vertices(clump))
        expect(lines.some((line) => within(v, line, 0.425, 0.23))).toBe(true)
  })

  it('reaches both ends of every line', () => {
    const { shrubs } = build()
    for (const [x, z, X, Z] of lines)
      for (const [u, v] of [
        [x, z],
        [X, Z],
      ])
        expect(shrubs.some((s) => Math.hypot(s[0] - u, s[2] - v) < 1e-6)).toBe(true)
  })

  it('clips the hedge to .4-.55 high and .65-.85 wide', () => {
    const { calls, shrubs } = build()
    expect(calls.shape).toHaveLength(shrubs.length * 2)
    shrubs.forEach(([u, y, v], i) => {
      const pair = calls.shape.slice(i * 2, i * 2 + 2)
      const points = pair.flatMap(vertices)
      const top = Math.max(...points.map((p) => p[1])) - y
      expect(top).toBeGreaterThanOrEqual(0.4)
      expect(top).toBeLessThanOrEqual(0.55)
      expect(y).toBeCloseTo(ground(u, v))
      const dx = pair[1][1] - pair[0][1],
        dz = pair[1][3] - pair[0][3]
      const gap = Math.hypot(dx, dz)
      const across = points.map((p) => ((p[0] - u) * dx + (p[2] - v) * dz) / gap)
      const width = Math.max(...across) - Math.min(...across)
      expect(width).toBeGreaterThanOrEqual(0.65)
      expect(width).toBeLessThanOrEqual(0.85)
    })
  })

  it('stands one thin board on two posts and a plinth', () => {
    const { calls } = build()
    const y = ground(-42.09, 142.68)
    expect(calls.box).toHaveLength(2)
    expect(calls.cyl).toHaveLength(2)
    const [plinth, face] = calls.box
    for (const [x, , z, w, , d] of calls.box) {
      expect(x).toBe(-42.09)
      expect(z).toBe(142.68)
      expect(w).toBeLessThanOrEqual(0.29)
      expect(d).toBe(1.36)
    }
    expect(plinth[1] + plinth[4] / 2).toBeCloseTo(y + 0.16)
    expect(face[1] - face[4] / 2).toBeCloseTo(y + 0.77)
    expect(face[1] + face[4] / 2).toBeCloseTo(y + 1.69)
    for (const [, cy, , , h] of calls.cyl) {
      expect(cy - h / 2).toBeCloseTo(plinth[1] + plinth[4] / 2)
      expect(cy + h / 2).toBeCloseTo(face[1] - face[4] / 2)
    }
  })

  it('adds contacts for the plinth and board only', () => {
    const { calls } = build()
    const y = ground(-42.09, 142.68)
    expect(calls.contacts).toHaveLength(2)
    const expected = [
      [-42.09, 142.68, 0.29, 1.36, 0, y - 0.06, y + 0.16],
      [-42.09, 142.68, 0.06, 1.36, 0, y + 0.77, y + 1.69],
    ]
    calls.contacts.forEach((contact, i) =>
      contact.forEach((value, j) => expect(value).toBeCloseTo(expected[i][j])),
    )
  })
})
