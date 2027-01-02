import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { lindeTrees, roseBeds } from '../src/world/grounds/spineGarden'
import { createContacts } from '../src/gameplay/contacts'
import { entrySurfaces } from '../src/world/grounds/surfaces'

test('the red paving stays between the two light approach strips, with open grass below', () => {
  for (const atlas of [true, false]) {
    const rects = []
    const ctx = new Proxy(
      {},
      {
        get(c, key) {
          if (key === 'fillRect')
            return (x, z, w, d) => rects.push({ x, z, w, d, color: c.fillStyle })
          return c[key] ?? (() => {})
        },
      },
    )
    entrySurfaces(ctx, atlas, data)
    const color = (x, z) =>
      rects.findLast((r) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d)?.color
    expect(color(-32.51, 146.4)).toBe(atlas ? '#fff9e9' : '#ad6852')
    expect(color(-32.51, 156.48)).toBe('#83a755')
    expect(color(-44.1, 146.4)).toBeUndefined()
    expect(color(-21.09, 146.4)).toBeUndefined()
  }
})

test('the two clipped terraces keep the four perimeter stair paths and both transverse paths clear', () => {
  const contacts = createContacts(),
    boxes = [],
    pots = []
  roseBeds(
    { contacts, box: (...v) => boxes.push(v), cyl: (...v) => pots.push(v), shape() {}, steps: {} },
    grid.elevation,
  )
  expect(pots.filter((p) => p[3] >= 0.48)).toHaveLength(2)
  for (const [x, z] of [
    [-42, 165.34],
    [-23.52, 165.45],
    [-32.5, 149.6],
    [-32.5, 165.6],
  ])
    expect(contacts.hits(x, z, 0.2, -2, 2)).toBe(true)
  for (const x of [-44.32, -21.24])
    for (let z = 144; z < 170; z += 0.08) expect(contacts.hits(x, z, 0.62, -2, 2)).toBe(false)
  for (const z of [146.4, 152.7, 162.5, 167.68])
    for (let x = -44; x < -21; x += 0.08) expect(contacts.hits(x, z, 0.62, -2, 2)).toBe(false)
})

test('four new low crowns occupy the garden islands', () => {
  const trees = []
  lindeTrees(trees, () => {})
  expect(trees.filter(([x, z]) => x < -23 && x > -42 && z > 132 && z < 144)).toHaveLength(4)
  expect(trees.find((t) => t[0] === -39.7)?.[6]).toBe('olive')
  expect(trees.some(([, z]) => z >= 144)).toBe(false)
})

test('coping has no coincident top faces at returns or the two plinths', () => {
  const boxes = []
  roseBeds({ box: (...b) => boxes.push(b), cyl() {}, shape() {} }, grid.elevation)
  // The return closes the 2 cm behind the coping at both ends.
  for (const edge of [149.74, 165.93])
    for (const x of [-42.61, -22.7]) {
      const y = (edge > 160 ? -0.689 : 0.09) - 0.17
      for (let z = edge - 0.29; z <= edge - 0.23; z += 0.002) {
        expect(
          boxes.some(
            ([u, v, q, w, h, d]) =>
              Math.abs(x - u) <= w / 2 + 1e-8 &&
              Math.abs(y - v) <= h / 2 &&
              Math.abs(z - q) <= d / 2 + 1e-8,
          ),
        ).toBe(true)
      }
    }
  for (let i = 0; i < boxes.length; i++) {
    const [x, y, z, w, h, d] = boxes[i]
    for (const [u, v, q, W, H, D] of boxes.slice(i + 1)) {
      if (Math.abs(x - u) >= (w + W) / 2 - 0.0001 || Math.abs(z - q) >= (d + D) / 2 - 0.0001)
        continue
      expect(Math.abs(y + h / 2 - (v + H / 2))).toBeGreaterThan(0.004)
    }
  }
})
