import { describe, expect, it } from 'vitest'
import { facade } from '../src/world/kit/campus'
import { mooreEnd } from '../src/world/bechtel/mooreEnd'

const wall = { x: 107.89, z: -276.735, base: 4.2, left: 100.46, right: 115.32, top: 12.35 }
const screen = { left: 106, right: 111.35, foot: 4.11, head: 12.1 }
const rows = [[4.9, 7.1], [8.44, 10.64]]
const near = 1e-6

// Bounds in campus x, height above the base and distance off the wall.
function bounds(points) {
  const span = (axis, from) => {
    const values = points.map(p => p[axis] - from)
    return [Math.min(...values), Math.max(...values)]
  }
  const [left, right] = span(0, 0), [lo, hi] = span(1, wall.base), [back, out] = span(2, wall.z)
  return { left, right, lo, hi, back, out }
}

function normal([p, q, r]) {
  const a = q.map((n, i) => n - p[i]), c = r.map((n, i) => n - q[i])
  const n = [a[1]*c[2]-a[2]*c[1], a[2]*c[0]-a[0]*c[2], a[0]*c[1]-a[1]*c[0]]
  const length = Math.hypot(...n)
  return n.map(value => value / length)
}

function build() {
  const quads = [], boxes = []
  const b = {
    quad(p, q, r, s, tint, response, glow = 0) {
      const points = [p, q, r, s]
      quads.push({ ...bounds(points), points, tint, glow })
    },
    box(x, y, z, w, h, d, tint) {
      boxes.push({ ...bounds([[x-w/2, y-h/2, z-d/2], [x+w/2, y+h/2, z+d/2]]), tint })
    },
  }
  mooreEnd(b, facade(b, wall.x, wall.base, wall.z, 0))
  const fronts = quads.filter(q => q.out - q.back < near)
  return {
    quads, boxes, fronts, parts: [...quads, ...boxes],
    panes: fronts.filter(q => q.tint === '#656965'),
    heads: fronts.filter(q => q.tint === '#262727'),
    blades: fronts.filter(q => q.tint === '#343537'),
    joints: fronts.filter(q => q.tint === '#928f87'),
    metal: boxes.filter(q => q.tint === '#343537'),
    panel: boxes.filter(q => q.tint === '#a6a39b'),
  }
}

const overlaps = (a, b) => a.left < b.right - near && b.left < a.right - near &&
  a.lo < b.hi - near && b.lo < a.hi - near

describe('Bechtel south end on Moore Walk', () => {
  it('stays on the existing wall and projects less than 20 cm', () => {
    const { parts } = build()
    for (const p of parts) {
      expect(p.left).toBeGreaterThanOrEqual(wall.left - near)
      expect(p.right).toBeLessThanOrEqual(wall.right + near)
      expect(p.lo).toBeGreaterThanOrEqual(-near)
      expect(p.hi).toBeLessThan(wall.top)
      expect(p.out).toBeGreaterThan(.01)
      expect(p.out).toBeLessThan(.2)
      // The concrete mass is already there.
      expect(p.right - p.left).toBeLessThan(10)
    }
  })

  it('frames the surveyed opening in metal, under a broad cap', () => {
    const { metal } = build()
    expect(Math.min(...metal.map(p => p.left))).toBeCloseTo(screen.left)
    expect(Math.max(...metal.map(p => p.right))).toBeCloseTo(screen.right)
    expect(Math.min(...metal.map(p => p.lo))).toBeCloseTo(screen.foot)
    expect(Math.max(...metal.map(p => p.hi))).toBeCloseTo(screen.head)
    const cap = metal.find(p => p.hi > screen.head - near)
    expect(cap.right - cap.left).toBeCloseTo(5.35)
    expect(cap.hi - cap.lo).toBeGreaterThan(1)
    expect(cap.lo).toBeGreaterThan(rows[1][1])
  })

  it('has two rows of six equal lights over a graphite spandrel', () => {
    const { panes, heads, fronts } = build()
    expect(panes).toHaveLength(12)
    expect(heads).toHaveLength(2)
    rows.forEach(([lo, hi], j) => {
      const row = panes.filter(p => Math.abs(p.lo - lo) < near).sort((a, b) => a.left - b.left)
      expect(row).toHaveLength(6)
      row.forEach((p, i) => {
        expect(p.right - p.left).toBeCloseTo(row[0].right - row[0].left)
        expect(p.hi).toBeCloseTo(heads[j].lo)
        if (i) expect(p.left).toBeCloseTo(row[i - 1].right)
      })
      expect(heads[j].hi).toBeCloseTo(hi)
      expect(heads[j].left).toBeCloseTo(row[0].left)
      expect(heads[j].right).toBeCloseTo(row[5].right)
    })
    const [spandrel, ...rest] = fronts.filter(p => p.tint === '#292b2d')
    expect(rest).toHaveLength(0)
    expect(spandrel.lo).toBeLessThan(rows[0][0])
    expect(spandrel.hi).toBeGreaterThan(rows[1][1])
    expect(spandrel.out).toBeLessThan(panes[0].out - .03)
  })

  it('covers each joint between lights with a fine mullion', () => {
    const { metal, panes } = build()
    const mullions = metal.filter(p => p.right - p.left < .06)
    expect(mullions).toHaveLength(5)
    const seams = panes.slice(0, 5).map(p => p.right)
    for (const m of mullions) {
      expect(seams.some(x => Math.abs(x - (m.left + m.right) / 2) < near)).toBe(true)
      expect(m.lo).toBeLessThan(rows[0][0])
      expect(m.hi).toBeGreaterThan(rows[1][1])
      expect(m.out).toBeGreaterThan(panes[0].out)
    }
  })

  it('carries evenly spaced sun blades outside the glazing only', () => {
    const { blades, panes, metal } = build()
    expect(blades).toHaveLength(20)
    const jamb = Math.max(...metal.map(p => p.out))
    for (const [lo, hi] of rows) {
      const row = blades.filter(p => p.lo > lo && p.hi < hi).sort((a, b) => a.lo - b.lo)
      expect(row).toHaveLength(10)
      row.forEach((p, i) => {
        expect(p.out).toBeGreaterThan(panes[0].out + .05)
        expect(p.out).toBeLessThan(jamb)
        expect(p.hi - p.lo).toBeLessThan(.05)
        if (i) expect(p.lo - row[i - 1].lo).toBeCloseTo(.22)
      })
    }
  })

  it('lights only the glass, with a dimmer warm shadow at each head', () => {
    const { panes, heads, quads } = build()
    const dimmest = Math.min(...panes.map(p => p.glow))
    expect(new Set(panes.map(p => p.glow)).size).toBeGreaterThan(3)
    for (const p of heads) {
      expect(p.glow).toBeGreaterThan(.1)
      expect(p.glow).toBeLessThan(dimmest)
    }
    expect(quads.filter(p => p.glow !== 0)).toHaveLength(panes.length + heads.length)
  })

  it('raises the blank panel over a black shadow and steps under the screen', () => {
    const { panel, fronts } = build()
    const [lower, upper] = [...panel].sort((a, b) => a.lo - b.lo)
    expect(panel).toHaveLength(2)
    expect([lower.left, lower.right, lower.hi]).toEqual([102.5, 106.1, 4.11].map(n => expect.closeTo(n)))
    expect([upper.left, upper.right, upper.lo]).toEqual([102.5, 106, 4.11].map(n => expect.closeTo(n)))
    expect(upper.out).toBeCloseTo(lower.out)
    expect(lower.out).toBeLessThan(.1)
    const [shadow, ...rest] = fronts.filter(p => p.tint === '#222329')
    expect(rest).toHaveLength(0)
    expect((shadow.lo + shadow.hi) / 2).toBeCloseTo(.35)
    expect(shadow.hi).toBeCloseTo(lower.lo)
    expect(shadow.out).toBeLessThan(lower.out)
    expect([shadow.left, shadow.right]).toEqual([102.5, 106.1].map(n => expect.closeTo(n)))
  })

  it('keeps forming joints and pour seams clear of the screen and panel', () => {
    const { joints, panel } = build()
    const opening = { left: screen.left, right: screen.right, lo: screen.foot, hi: screen.head }
    for (const p of joints)
      for (const other of [opening, ...panel]) expect(overlaps(p, other)).toBe(false)
    const level = joints.filter(p => p.right - p.left > p.hi - p.lo)
    const upright = joints.filter(p => p.right - p.left < p.hi - p.lo)
    for (const v of [3.67, 7.34]) {
      const run = level.filter(p => Math.abs((p.lo + p.hi) / 2 - v) < near)
      expect(run).toHaveLength(2)
      expect(Math.min(...run.map(p => p.left))).toBeCloseTo(wall.left)
      expect(Math.max(...run.map(p => p.right))).toBeCloseTo(wall.right)
    }
    expect(level).toHaveLength(4)
    expect(upright).toHaveLength(4)
    for (const p of upright) expect(p.right - p.left).toBeLessThan(.02)
  })

  it('winds sheets outward without overlaps on a shared plane', () => {
    const { quads, fronts } = build()
    for (const q of quads) {
      const [, up, out] = normal(q.points)
      if (fronts.includes(q)) expect(out).toBeCloseTo(1)
      else expect(Math.abs(up)).toBeCloseTo(1)
    }
    fronts.forEach((a, i) => {
      for (const b of fronts.slice(i + 1))
        if (Math.abs(a.out - b.out) < near) expect(overlaps(a, b)).toBe(false)
    })
  })

  it('fits a 320 triangle budget', () => {
    const { quads, boxes } = build()
    expect(quads.length * 2 + boxes.length * 12).toBeLessThanOrEqual(320)
  })
})
