import { beforeEach, afterEach, test, expect, vi } from 'vitest'
import { interior } from '../src/interiors/interiors'
import { oakTable } from '../src/world/hameetman/marketFurniture'
import { stubRoomCanvas } from './roomCanvas'

const boxes = vi.hoisted(() => [])
vi.mock('../src/interiors/roomKit', async (original) => {
  const real = await original()
  return {
    ...real,
    roomKit: (...args) => {
      const kit = real.roomKit(...args)
      return {
        ...kit,
        box: (...part) => {
          boxes.push(part)
          return kit.box(...part)
        },
      }
    },
  }
})

beforeEach(() => {
  stubRoomCanvas()
  boxes.length = 0
})
afterEach(() => vi.unstubAllGlobals())

test('the oak slab stands on three open trestles joined by one low stretcher', () => {
  const r = interior({ code: '051', base: -1.36 })
  try {
    const { x: center, z: middle, length } = oakTable
    const base = boxes.filter(
      ([x, y, z]) => Math.abs(x - center) < 0.4 && y < 0.69 && Math.abs(z - middle) < length / 2,
    )
    // No closed panel remains under the slab.
    expect(base.filter(([, , , w, h]) => w > 0.3 && h > 0.3)).toEqual([])
    const stations = [-0.41, 0, 0.41].map((k) => middle + k * length)
    for (const station of stations) {
      const parts = base.filter(([, , z, , , d]) => Math.abs(z - station) < 0.01 && d < 1)
      const posts = parts.filter(([, , , w, h]) => w < 0.12 && h > 0.5)
      expect(posts.length, String(station)).toBe(2)
      expect(posts[0][0] + posts[1][0]).toBeCloseTo(2 * center)
      const feet = parts.filter(([, y]) => y < 0.1)
      expect(feet).toHaveLength(1)
      const [footX, footY, , span, rise] = feet[0]
      expect(footY - rise / 2).toBeCloseTo(0, 4)
      for (const [x, y, , w, h] of posts) {
        expect(footY + rise / 2).toBeCloseTo(y - h / 2, 4)
        expect(Math.abs(footX - x) + w / 2).toBeLessThanOrEqual(span / 2)
        expect(Math.abs(x - center) + w / 2).toBeLessThanOrEqual(0.35)
        expect(y + h / 2).toBeCloseTo(0.694, 3)
      }
      const bars = parts.filter(([, y, , w, h]) => Math.abs(y - 0.22) < 0.01 && w > 0.4 && h < 0.1)
      expect(bars.length, String(station)).toBe(1)
      expect(bars[0][3]).toBeLessThan(2 * Math.abs(center - posts[0][0]))
      const rail = base.find(([, , , , , d]) => d > 1)
      expect(bars[0][4]).toBeGreaterThan(rail[4])
    }
    const stretchers = base.filter(([, , , , , d]) => d > 1)
    expect(stretchers.length).toBe(1)
    const [x, y, z, w, h, d] = stretchers[0]
    expect([x, y, z]).toEqual([center, 0.22, middle])
    expect(Math.max(w, h)).toBeLessThan(0.12)
    expect(d).toBeCloseTo(0.82 * length)
  } finally {
    r.dispose()
  }
})

test('the exposed grid clears the queue ducts and the canopy has a recessed front edge', () => {
  const room = interior({ code: '051', base: -1.36 })
  try {
    const beams = boxes.filter(([,y,,w,h,d]) => y > 3.7 && w < 0.2 && h > 0.12 && d > 20)
    expect(beams.length).toBeGreaterThanOrEqual(3)
    for(const [x,y,,w,h] of beams) {
      expect(y-h/2).toBeGreaterThan(3.4)
      for(const duct of [-2.15,0.91,3.29]) expect(Math.abs(x-duct)).toBeGreaterThan(0.24+w/2)
    }
    expect(boxes.some(([,y,z,w,h,d]) => z < -1.79 && z > -1.94 && w > 4 && d < 0.15 && y-h/2 > 2.8 && h > 0.2)).toBe(true)
  } finally { room.dispose() }
})
