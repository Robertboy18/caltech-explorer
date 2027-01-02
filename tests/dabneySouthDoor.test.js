import { describe, expect, it } from 'vitest'
import { historicFront } from '../src/world/dabney/historicFronts'

// South edge of building 040 after build.js clips the low east wing at X 18.5.
const clipped = [-18.37, 56.63, 18.5, 56.57]
const sill = 1.12,
  eye = 2.62
const mapped = -10.44 // Facilities point #25
const gap = [-11.075, -9.795] // Between the neighbouring window sills.
const trim = 0.235 // Front of those sills, measured from the plaster.
const plinth = '#94856f',
  glass = '#315565',
  brass = '#c39d58'
const slack = 0.001

function front(edge) {
  const [x, z, X, Z] = edge
  const boxes = [],
    treads = []
  const t = Math.atan2(z - Z, X - x)
  const b = {
    box(px, py, pz, w, h, d, c) {
      const out = (px - (x + X) / 2) * Math.sin(t) + (pz - (z + Z) / 2) * Math.cos(t)
      boxes.push({
        x: px,
        z: pz,
        w,
        h,
        c,
        west: px - w / 2,
        east: px + w / 2,
        foot: py - h / 2,
        head: py + h / 2,
        front: out + d / 2,
      })
    },
    tread: (...args) => treads.push(args),
    cyl() {},
    quad() {},
  }
  const drawn = historicFront(b, { code: '040', base: sill, h: 10.5 }, ...edge, () => sill)
  return { boxes, treads, drawn, len: Math.hypot(X - x, Z - z) }
}

const covers = (x, y) => (a) => a.west < x && a.east > x && a.foot < y && a.head > y
const inGap = (a) => a.x > gap[0] && a.x < gap[1]
// The hall's coping spans the whole wall, and its middle falls in the gap.
const doorParts = (boxes) => boxes.filter((a) => inGap(a) && a.foot > sill - slack && a.w < 3)

describe('Dabney south door', () => {
  it('shows a glazed door at eye level at the mapped entry', () => {
    const { boxes, drawn } = front(clipped)
    expect(drawn).toBe(true)
    for (const x of [mapped, -10.5])
      expect(boxes.filter(covers(x, eye)).some((a) => a.c === glass)).toBe(true)
  })

  it('fits between the sills, at the threshold and within the trim depth', () => {
    const { boxes, treads } = front(clipped)
    const parts = doorParts(boxes)
    expect(parts.length).toBeGreaterThan(0)
    const west = Math.min(...parts.map((a) => a.west)),
      east = Math.max(...parts.map((a) => a.east)),
      foot = Math.min(...parts.map((a) => a.foot)),
      head = Math.max(...parts.map((a) => a.head))
    expect(east - west).toBeCloseTo(1.18, 2)
    expect((west + east) / 2).toBeCloseTo(mapped, 2)
    expect(west).toBeGreaterThan(gap[0])
    expect(east).toBeLessThan(gap[1])
    expect(foot).toBeCloseTo(sill, 3)
    for (const a of parts) {
      expect(a.z).toBeGreaterThan(56.6)
      expect(a.front).toBeGreaterThan(0)
      expect(a.front).toBeLessThanOrEqual(trim)
    }
    // Only the plaster behind the door may cross its outline.
    const crossing = boxes.filter(
      (a) =>
        !inGap(a) &&
        a.front > slack &&
        a.west < east - slack &&
        a.east > west + slack &&
        a.foot < head - slack &&
        a.head > foot + slack,
    )
    expect(crossing).toEqual([])
    expect(treads).toEqual([])
  })

  it('has one handle and keeps both handles of the central portal', () => {
    const handles = front(clipped).boxes.filter((a) => a.c === brass)
    expect(handles.filter(inGap)).toHaveLength(1)
    expect(handles.filter((a) => Math.abs(a.x) < 0.3)).toHaveLength(2)
    expect(handles).toHaveLength(3)
  })

  it('opens the plinth only above the threshold', () => {
    const base = front(clipped).boxes.filter((a) => a.c === plinth)
    const at = (x, y) => base.some(covers(x, y))
    for (const x of [-11, mapped, -9.88]) {
      expect(at(x, sill + 0.3)).toBe(false)
      expect(at(x, sill - 0.2)).toBe(true)
    }
    for (const x of [-18.3, -11.06, -9.82, 0, 18.4]) {
      expect(at(x, sill + 0.3)).toBe(true)
      expect(at(x, sill - 0.2)).toBe(true)
    }
  })

  it.each([
    ['north end', [18.5, 2, -18.37, 2], 1.46, 0],
    ['courtyard', [-10.44, 22, -10.44, 50], 0.92, 2],
    ['west side', [-18.37, 20, -18.37, 56.63], 0.92, 2],
    ['partial south edge', [-18.37, 56.63, -2, 56.6], 0.92, 2],
  ])('leaves the %s unchanged', (_, edge, height, handles) => {
    const { boxes, len } = front(edge)
    const whole = boxes.filter(
      (a) => a.c === plinth && Math.abs(a.w - len) < slack && Math.abs(a.h - height) < slack,
    )
    expect(whole).toHaveLength(1)
    expect(boxes.filter((a) => a.c === brass)).toHaveLength(handles)
  })
})
