import { describe, expect, it } from 'vitest'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

// Mapped west edge of #041. Outer rings run north to south on this side.
const start = [36.7, 1.72],
  end = [36.68, 17.88]
const L = Math.hypot(end[0] - start[0], end[1] - start[1])
const a = (end[0] - start[0]) / L,
  c = (end[1] - start[1]) / L
const landing = -0.31,
  near = 1e-6
const glass = ['#333842', '#494b4e'],
  bulb = '#fff3d4',
  black = '#1d1c1d'

function draw(i = 1, len = L, base = 0.42) {
  const planes = [],
    boxes = []
  const drawn = oliveLabFace(
    { code: '041', base, h: 11.2 },
    i,
    len,
    (u, v, w, H, s, color) =>
      planes.push({ left: u, right: u + w, bottom: v, top: v + H, back: s, front: s, color }),
    (u, v, w, H, s, D, color) =>
      boxes.push({
        left: u - w / 2,
        right: u + w / 2,
        bottom: v - H / 2,
        top: v + H / 2,
        back: s - D / 2,
        front: s + D / 2,
        color,
      }),
  )
  return { drawn, base, h: 11.2, planes, boxes, all: [...planes, ...boxes] }
}

// Same transform as pos() in build.js.
const world = (u, v, s, base) => [start[0] + u * a - c * s, base + v, start[1] + u * c + a * s]
const extent = (parts, key, fn) => fn(...parts.map((p) => p[key]))
const overlap = (p, q) =>
  Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) *
  Math.max(0, Math.min(p.top, q.top) - Math.max(p.bottom, q.bottom))
const area = (p) => (p.right - p.left) * (p.top - p.bottom)
const panes = (face) => face.all.filter((p) => glass.includes(p.color))

describe('Spalding west wall', () => {
  it('puts the glazed pair at its surveyed world position', () => {
    for (const base of [0, 0.42, -0.2]) {
      const face = draw(1, L, base),
        lights = panes(face)
      expect(face.drawn).toBe(true)
      expect(lights).toHaveLength(4)
      const u = (extent(lights, 'left', Math.min) + extent(lights, 'right', Math.max)) / 2
      const [x, y, z] = world(u, landing - base, -0.22, base)
      expect(z).toBeCloseTo(7.21, 2)
      expect(y).toBeCloseTo(landing, 6)
      // The face looks west, so the recess runs east into the building.
      expect(x).toBeGreaterThan(36.88)
      expect(world(u, 0, 1, base)[0]).toBeLessThan(35.8)
    }
  })

  it('leaves blank wall everywhere above the recess', () => {
    const face = draw(),
      head = landing + 2.5 - face.base
    for (const pane of panes(face)) expect(pane.top).toBeLessThan(head)
    const upper = face.all.filter((p) => p.top > head + 0.05)
    // Three sheets of wall and the existing roof coping.
    expect(upper).toHaveLength(4)
    expect(upper.every((p) => p.color === '#ede5da')).toBe(true)
  })

  it('cuts a real opening from z 6 to 11 and 2.5 m above the landing', () => {
    const face = draw(),
      floor = landing - face.base
    const mouth = { left: 6 - start[1], right: 11 - start[1], bottom: floor, top: floor + 2.5 }
    const skin = face.all.filter((p) => Math.abs(p.front) < near)
    for (const part of skin) expect(overlap(part, mouth)).toBeLessThan(near)
    expect(skin.reduce((sum, p) => sum + area(p), 0)).toBeCloseTo(L * (face.h + 4) - area(mouth), 5)
  })

  it('keeps wall out from behind the glass', () => {
    const face = draw(),
      lights = panes(face)
    for (const pane of lights) {
      expect(pane.front).toBeCloseTo(-0.22, 6)
      for (const part of face.all)
        if (part !== pane)
          expect(part.back <= pane.front + near ? overlap(part, pane) : 0).toBeLessThan(near)
    }
  })

  it('has no overlapping faces in one plane', () => {
    const { all } = draw()
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        if (Math.abs(all[i].front - all[j].front) < near)
          expect(overlap(all[i], all[j])).toBeLessThan(near)
  })

  it('frames a 1.9 by 2.1 m pair in pale metal with two pulls', () => {
    const face = draw(),
      floor = landing - face.base
    const frame = face.boxes.filter((p) => p.color === '#cbcaca')
    expect(extent(frame, 'right', Math.max) - extent(frame, 'left', Math.min)).toBeCloseTo(1.9, 6)
    expect(extent(frame, 'bottom', Math.min)).toBeCloseTo(floor, 6)
    expect(extent(frame, 'top', Math.max)).toBeCloseTo(floor + 2.1, 6)
    const pulls = face.boxes.filter((p) => p.color === '#29272a' && p.top - p.bottom > 0.3)
    expect(pulls).toHaveLength(2)
    const center = 7.21 - start[1]
    expect((pulls[0].left + pulls[1].right) / 2).toBeCloseTo(center, 6)
    for (const pull of pulls) expect(pull.front).toBeLessThan(0)
  })

  it('sets one black plate and one white light just south of the pair', () => {
    const face = draw(),
      jamb = 7.21 + 0.95 - start[1]
    for (const color of [black, bulb]) {
      const found = face.all.filter((p) => p.color === color)
      expect(found).toHaveLength(1)
      expect(found[0].left).toBeGreaterThan(jamb)
      expect(found[0].right).toBeLessThan(jamb + 0.6)
      expect(found[0].front).toBeLessThan(0)
    }
  })

  it('beds one thin mat in the landing, close to the wall', () => {
    const face = draw(),
      floor = landing - face.base
    const proud = face.all.filter((p) => p.front > near && p.top < face.h - 1)
    expect(proud).toHaveLength(1)
    const [mat] = proud
    expect(mat.bottom).toBeLessThan(floor)
    expect(mat.top - floor).toBeGreaterThan(0)
    expect(mat.top - floor).toBeLessThan(0.03)
    expect(mat.front).toBeLessThan(0.65)
    expect((mat.left + mat.right) / 2).toBeCloseTo(7.21 - start[1], 6)
  })

  it('leaves the other faces of the building alone', () => {
    for (const i of [0, 5]) expect(draw(i, 15)).toMatchObject({ drawn: false, all: [] })
    for (const i of [2, 3, 4]) {
      const face = draw(i, 15)
      expect(panes(face)).toHaveLength(18)
      expect(face.planes[0]).toMatchObject({
        left: 0,
        right: 15,
        bottom: -4,
        top: face.h,
        front: 0,
      })
    }
  })
})
