import { describe, expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { isBulb } from '../src/engine/lighting'
import { pathLamps } from '../src/world/grounds/pathLamps'
import { mallFurniture } from '../src/world/grounds/plazas'

const pool = [[-61, 82.1], [-36, 82.1], [-61.25, 102.94], [-36, 101.1]]
const study = [[110.58, -266.48], [98.41, -266.5]]
const isStudy = (x, z) => study.some(([u, v]) => u === x && v === z)
const ground = () => 2
const isPool = (x, z) => pool.some(([u, v]) => u === x && v === z)

function draw() {
  const cylinders = [], shapes = [], contacts = createContacts()
  mallFurniture({
    contacts,
    box() {},
    bench() {},
    cyl: (x, y, z, r, h, c) => cylinders.push({ x, y, z, r, h, c }),
    shape: (g, x, y, z, w, h, d, c) => shapes.push({ g, x, y, z, w, h, d, c }),
  }, ground)
  return { cylinders, shapes, contacts }
}
const at = (list, x, z) => list.filter((o) => o.x === x && o.z === z)

describe('reflecting pool pedestrian lamps', () => {
  test('keeps all four points in the path lamp layout', () => {
    for (const [x, z] of pool)
      expect(pathLamps.filter(([u, v]) => u === x && v === z)).toHaveLength(1)
  })

  test('draws a short brown post and broad flat cap', () => {
    const { cylinders } = draw()
    for (const [x, z] of pool) {
      const parts = at(cylinders, x, z)
      expect(parts).toHaveLength(2)
      const [post, cap] = parts
      expect(post.y - post.h / 2).toBeCloseTo(2)
      expect(cap.y + cap.h / 2).toBeCloseTo(2.85)
      expect(cap.c).toBe(post.c)
      expect(cap.r).toBeGreaterThan(post.r * 2)
      expect(cap.h).toBeLessThan(cap.r)
      expect(post.h).toBeGreaterThan(.7)
      expect(cap.r).toBeLessThan(.16)
      expect(cap.h).toBeLessThan(.05)
    }
  })

  test('shares one upward flared emitting diffuser', () => {
    const { shapes, cylinders } = draw()
    // The shielded pair on Moore Walk uses the same tapered profile
    // for the opaque support below its separate diffuser.
    expect(shapes).toHaveLength(pool.length + study.length)
    expect(shapes.filter(p => isBulb(p.c))).toHaveLength(pool.length)
    for (const [x, z] of study) {
      const fittings = at(shapes,x,z)
      expect(fittings).toHaveLength(1)
      const stem = fittings[0]
      expect(isBulb(stem.c)).toBe(false)
      const [foot, post, diffuser, hood] = at(cylinders, x, z)
      expect(foot.y - foot.h / 2).toBeLessThanOrEqual(ground())
      expect(stem.y - stem.h / 2).toBeCloseTo(post.y + post.h / 2, 2)
      expect(stem.y + stem.h / 2).toBeCloseTo(diffuser.y - diffuser.h / 2, 2)
      expect(isBulb(diffuser.c)).toBe(true)
      expect(hood.y - hood.h / 2).toBeCloseTo(diffuser.y + diffuser.h / 2, 2)
      expect(hood.r).toBeGreaterThan(diffuser.r)
      expect(hood.y + hood.h / 2).toBeCloseTo(5.59)
    }
    expect(new Set(shapes.map((s) => s.g)).size).toBe(1)
    const { radiusTop, radiusBottom } = shapes[0].g.parameters
    expect(radiusTop).toBeGreaterThan(radiusBottom)
    for (const [x, z] of pool) {
      const [diffuser] = at(shapes, x, z)
      const [post, cap] = at(cylinders, x, z)
      expect(isBulb(diffuser.c)).toBe(true)
      expect(diffuser.y - diffuser.h / 2).toBeCloseTo(post.y + post.h / 2)
      expect(diffuser.y + diffuser.h / 2).toBeCloseTo(cap.y - cap.h / 2)
      expect(diffuser.w * radiusTop).toBeLessThan(cap.r)
    }
  })

  test('uses fewer triangles than a tall path lamp', () => {
    const { g } = draw().shapes[0]
    const cylinder = 96
    expect(2 * cylinder + g.index.count / 3).toBeLessThan(3 * cylinder)
  })

  test('blocks walking at the lamp and clears flight above it', () => {
    const { contacts } = draw()
    for (const [x, z] of pool) {
      expect(contacts.hits(x, z, 0.1, 2, 3.7)).toBe(true)
      expect(contacts.hits(x, z, 0.1, 2.86, 3.2)).toBe(false)
    }
  })

  test('leaves every other path lamp tall', () => {
    const { cylinders, contacts } = draw()
    for (const [x, z] of pathLamps) {
      if (isPool(x, z)) continue
      const parts = isStudy(x,z) ? [0.114, 3.036, 0.088, 0.266] : [3.7, 0.14, 0.26]
      expect(at(cylinders, x, z).map((c) => c.h)).toEqual(parts)
      expect(contacts.hits(x, z, 0.01, 5, 5.5)).toBe(true)
    }
  })
})
