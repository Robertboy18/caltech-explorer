import { describe, expect, test } from 'vitest'
import { southFront } from '../src/world/houses/southHouses'
import { courtStairs, parapet } from '../src/world/houses/courtStairs'
import { createContacts } from '../src/gameplay/contacts'
import { hideCover } from '../src/gameplay/hideCover'
import cover from '../src/gameplay/hideCover.json'
import campus from '../public/data/campus.json'
import { paintedGreen } from '../scripts/hide-paint.mjs'

// Fleming's edge closing the cloister court, by its surveyed endpoints.
const base = -1.485,
  floor = base + 0.03
const ground = () => floor
const { center, wall, face, half, end } = courtStairs

const boxes = [],
  quads = []
const contacts = createContacts()
const batch = {
  box: (x, y, z, w, h, d, color, ry = 0, rz = 0) =>
    boxes.push({ x, y: y - floor, z, w, h, d, color, ry, rz }),
  cyl() {},
  quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }),
  contacts,
}
southFront(batch, { code: '057', base }, 230.76, 133.28, 203.42, 133.29, ground)

// A walker's body, from the ground to the top of the head.
const stops = (x, z, r = 0.22) => !!contacts.hits(x, z, r, floor, floor + 1.86)
// A camera or flyer at one height.
const flies = (x, z, h) => !contacts.hits(x, z, 0.1, floor + h, floor + h + 0.12)
const of = (color) => boxes.filter((b) => b.color === color)

describe('the twin stairs of the cloister court', () => {
  test('replace the red door and the rows of small casements', () => {
    expect(of('#79392c')).toHaveLength(0)
    expect(of('#374955').filter((b) => b.y > 5)).toHaveLength(0)
  })

  test('are not crossed by the sashes of the house behind the wall', () => {
    // Dabney's outline shares this edge, a few centimetres to the south.
    const drawn = []
    const draw = (...a) => drawn.push(a)
    const behind = southFront({ box: draw, cyl: draw, quad: draw }, { code: '058', base: -4.748 },
      230.98, 133.39, 203.85, 133.42, ground)
    expect(behind).toBe(true)
    expect(drawn).toEqual([])
    // So the front wall has to close both corners by itself.
    const [panel] = boxes.filter((b) => b.color === '#f6eedb' && b.h === 10)
    expect(panel.x - panel.w / 2).toBeLessThan(203.45)
    expect(panel.x + panel.w / 2).toBeGreaterThan(230.95)
  })

  test('stand on a tiled terrace with the lawn in front of it', () => {
    const green = paintedGreen(campus)
    for (const x of [207, 212, center, 221]) {
      expect(green(x, face - 1), `tile at ${x}`).toBe(false)
      expect(green(x, face - 3), `lawn at ${x}`).toBe(true)
    }
  })

  test('stop a walker in front of both flights and the landing', () => {
    for (let dx = 0; dx <= end - 0.1; dx += 0.4)
      for (const side of [-1, 1]) {
        const x = center + side * dx
        expect(stops(x, face - 0.1), `at ${x.toFixed(1)}`).toBe(true)
        expect(stops(x, face + 0.6), `inside at ${x.toFixed(1)}`).toBe(true)
        expect(stops(x, face - 0.75), `before ${x.toFixed(1)}`).toBe(false)
      }
  })

  test('climb outward from the landing and let a flyer pass above them', () => {
    let last = 0
    for (let d = 0; d <= end - half; d += 0.25) {
      expect(parapet(d)).toBeGreaterThanOrEqual(last)
      last = parapet(d)
    }
    for (const side of [-1, 1]) {
      const foot = center + side * (half + 0.3),
        top = center + side * (end - 1)
      expect(flies(foot, face + 0.5, 2)).toBe(true)
      expect(flies(foot, face + 0.5, 1)).toBe(false)
      expect(flies(top, face + 0.5, 5.3)).toBe(false)
      expect(flies(top, face + 0.5, 6.2)).toBe(true)
      expect(flies(center, face + 0.5, 0.5)).toBe(true)
    }
  })

  test('leave no pocket a walker could enter and not leave', () => {
    // The clipped hedge planted for hide-and-seek stands beside the east flight.
    hideCover(
      { box() {}, cyl() {}, quad() {}, shape() {}, contacts, steps: { shrubs: [] } },
      ground,
      cover.pieces.filter((p) => p.id === 'houses-16'),
    )
    const step = 0.1,
      west = 203.9,
      north = 126,
      cols = Math.floor((230.5 - west) / step),
      rows = Math.floor((wall - 0.82 - north) / step)
    const free = (i, j) => !stops(west + i * step, north + j * step)
    const seen = new Set()
    const queue = []
    const visit = (i, j) => {
      if (i < 0 || j < 0 || i >= cols || j >= rows || seen.has(j * cols + i) || !free(i, j)) return
      seen.add(j * cols + i)
      queue.push([i, j])
    }
    for (let i = 0; i < cols; i++) visit(i, 0)
    while (queue.length) {
      const [i, j] = queue.pop()
      visit(i + 1, j)
      visit(i - 1, j)
      visit(i, j + 1)
      visit(i, j - 1)
    }
    const pockets = []
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        if (free(i, j) && !seen.has(j * cols + i))
          pockets.push([(west + i * step).toFixed(1), (north + j * step).toFixed(1)])
    expect(pockets).toEqual([])
  })

  test('frame three grilled casements with iron crests over the landing', () => {
    const panes = of('#374955')
      .filter((b) => b.y > 2.2 && b.w > 0.7)
      .sort((a, b) => a.x - b.x)
    expect(panes).toHaveLength(3)
    expect(panes[1].x).toBeCloseTo(center)
    for (const [i, pane] of panes.entries()) {
      expect(pane.x - center).toBeCloseTo((i - 1) * 3.5)
      expect(pane.y - pane.h / 2).toBeGreaterThan(1.9)
      const iron = boxes.filter((b) => b.color === '#2b2b2c' && Math.abs(b.x - pane.x) < 0.75)
      const bars = iron.filter((b) => b.h > 1.4 && b.w < 0.04)
      expect(bars.length).toBeGreaterThanOrEqual(8)
      // The grille stands proud of the glass, with the crest above it.
      expect(Math.max(...bars.map((b) => b.z))).toBeLessThan(pane.z - 0.08)
      expect(Math.max(...iron.map((b) => b.y))).toBeGreaterThan(pane.y + pane.h / 2 + 0.45)
    }
  })

  test('set a panelled door under each flight, clear of the steps above', () => {
    const leaves = of('#59392a').sort((a, b) => a.x - b.x)
    expect(leaves).toHaveLength(2)
    expect((leaves[0].x + leaves[1].x) / 2).toBeCloseTo(center)
    for (const leaf of leaves) {
      expect(leaf.y - leaf.h / 2).toBeLessThan(0.1)
      expect(leaf.h).toBeGreaterThan(2)
      expect(leaf.z).toBeLessThan(face)
      const d = Math.abs(leaf.x - center) - half - leaf.w / 2
      expect(leaf.y + leaf.h / 2).toBeLessThan(parapet(d) - 1)
    }
  })

  test('draw nothing through the wall or beyond the corners of the court', () => {
    for (const b of boxes) {
      expect(Math.abs(b.x - center) - (b.ry || b.rz ? 0 : b.w / 2)).toBeLessThan(end + 0.2)
    }
    for (const q of quads)
      for (const [x, , z] of q.points) {
        expect(Math.abs(x - center)).toBeLessThan(end + 0.2)
        expect(z).toBeLessThan(wall + 0.01)
      }
  })
})
