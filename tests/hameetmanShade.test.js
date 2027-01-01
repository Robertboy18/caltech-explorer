import { beforeAll, describe, expect, test } from 'vitest'
import { hameetman } from '../src/world/hameetman/hameetman'

// A raised base catches geometry that forgets the building datum.
const base = 2
const snow = '#f8f7f2'
const lamp = '#f9f3da'
// Original outline of the canopy over the high landing.
const canopy = { left: 117.15, right: 122.09, north: 21.53, south: 25.07, bottom: 8.185, top: 8.515 }
const boxes = [], quads = [], treads = [], solids = []

const values = (corners, axis) => corners.map((p) => p[axis])
const flat = (corners, axis) => Math.max(...values(corners, axis)) - Math.min(...values(corners, axis)) < 1e-6
const middle = (corners, axis) => values(corners, axis).reduce((sum, v) => sum + v, 0) / corners.length
function normal([a, b, c]) {
  const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i])
  return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
}
const stairQuads = () => quads.filter(({ corners }) => corners.every(([x, , z]) => x < 126.9 && z < 26))
const cheek = () => stairQuads().filter(({ corners }) => corners.every(([, y, z]) => y < base + 5 && z > 23.3 && z < 23.6))
const soffit = () => stairQuads().filter(({ corners }) => flat(corners, 1) && corners[0][1] > base + 8)
const area = ({ corners }) =>
  (Math.max(...values(corners, 0)) - Math.min(...values(corners, 0))) *
  (Math.max(...values(corners, 2)) - Math.min(...values(corners, 2)))

beforeAll(() => {
  hameetman({
    box: (...a) => boxes.push(a),
    quad: (...a) => quads.push({ corners: a.slice(0, 4), color: a[4] }),
    tread: (...a) => treads.push(a),
    steps: { solids: { box: (...a) => solids.push(a) } },
  }, { base })
})

describe('Hameetman north stair', () => {
  test('a pale sloping cheek covers every exposed tread end', () => {
    const face = cheek().find(({ corners }) => flat(corners, 2) && normal(corners)[2] < 0)
    expect(face).toBeDefined()
    expect(face.color).toBe(snow)
    const { corners } = face
    const toe = Math.max(...values(corners, 0)), crest = Math.min(...values(corners, 0))
    const height = (x) => Math.max(...corners.filter((p) => p[0] === x).map((p) => p[1]))
    const lip = (x) => height(toe) + (toe - x) / (toe - crest) * (height(crest) - height(toe))
    expect(toe).toBeGreaterThan(126.47)
    expect(crest).toBeLessThan(120.95)
    // The toe is a low upright end, not a wedge running out to nothing.
    expect(height(toe) - base).toBeGreaterThan(.2)
    expect(height(toe) - base).toBeLessThan(.3)
    expect(Math.min(...values(corners, 1))).toBeLessThan(base - .2)
    for (const [x, y, , w, h] of treads.slice(0, 22)) {
      const nosing = Math.min(toe, x + w / 2), top = y + h / 2
      expect(lip(nosing)).toBeGreaterThan(top + .02)
      expect(lip(nosing)).toBeLessThan(top + .12)
    }
  })

  test('the cheek is closed and stays inside the treads and rail line', () => {
    const parts = cheek()
    // Two sides, two ends and the sloping top.
    expect(parts).toHaveLength(5)
    expect(parts.some(({ corners }) => normal(corners)[1] > .01)).toBe(true)
    for (const [x, , z] of parts.flatMap(({ corners }) => corners)) {
      expect(x).toBeGreaterThan(120.907)
      expect(x).toBeLessThan(126.499)
      expect(z).toBeGreaterThan(23.4)
      expect(z).toBeLessThan(23.54)
      // Tread ends sit at 23.48. Stay clear of that plane.
      expect(Math.abs(z - 23.48)).toBeGreaterThan(.01)
    }
  })

  test('timber fills the canopy above the bottom of its white fascia', () => {
    const planks = soffit().filter(({ color }) => color !== lamp)
    expect(planks.length).toBeGreaterThan(9)
    expect(planks.length).toBeLessThan(33)
    expect(planks.reduce((sum, q) => sum + area(q), 0)).toBeGreaterThan(15)
    for (const { corners, color } of planks) {
      expect(color).not.toBe(snow)
      expect(normal(corners)[1]).toBeLessThan(0)
      expect(corners[0][1]).toBeGreaterThan(base + canopy.bottom + .04)
      for (const [x, , z] of corners) {
        expect(x).toBeGreaterThan(canopy.left)
        expect(x).toBeLessThan(canopy.right)
        expect(z).toBeGreaterThan(canopy.north)
        expect(z).toBeLessThan(canopy.south)
      }
    }
    const roof = boxes.filter(([x, y, z, , , , color]) =>
      color === snow && y > base + 8 && y < base + 8.6 && x < 123 && z < 26)
    const extent = (axis, sign) =>
      Math.max(...roof.map((a) => sign * a[axis] + a[axis + 3] / 2)) * sign
    expect(extent(0, -1)).toBeCloseTo(canopy.left)
    expect(extent(0, 1)).toBeCloseTo(canopy.right)
    expect(extent(2, -1)).toBeCloseTo(canopy.north)
    expect(extent(2, 1)).toBeCloseTo(canopy.south)
    expect(extent(1, -1)).toBeCloseTo(base + canopy.bottom)
    expect(extent(1, 1)).toBeCloseTo(base + canopy.top)
    // Nothing white may hang below the timber except the narrow fascia.
    const level = planks[0].corners[0][1]
    for (const [, y, , w, h, d] of roof)
      if (y - h / 2 < level) expect(Math.min(w, d)).toBeLessThan(.2)
  })

  test('a few small disks sit just below the timber', () => {
    const disks = soffit().filter(({ color }) => color === lamp)
    const planks = soffit().filter(({ color }) => color !== lamp)
    expect(disks.length).toBeGreaterThan(0)
    const level = planks[0].corners[0][1]
    for (const { corners } of disks) {
      expect(normal(corners)[1]).toBeLessThan(0)
      expect(level - corners[0][1]).toBeGreaterThan(.005)
      expect(level - corners[0][1]).toBeLessThan(.03)
      expect(area({ corners })).toBeLessThan(.04)
    }
    const lights = new Set(disks.map(({ corners }) => Math.round(middle(corners, 0))))
    expect(lights.size).toBe(3)
  })

  test('the corner post still meets the raised soffit', () => {
    const post = boxes.find(([x, , z]) => x === 117.97 && z === 22.32)
    const level = soffit().find(({ color }) => color !== lamp)?.corners[0][1]
    expect(post[1] + post[4] / 2).toBeGreaterThan(level)
  })

  test('a slim rail follows the flight along the inner wall', () => {
    const rails = boxes.filter(([x, , z, w]) => w > 5 && x > 121 && x < 126 && z > 25.3 && z < 25.47)
    expect(rails).toHaveLength(1)
    const [[x, y, , , h, d, , , slope]] = rails
    expect(Math.max(h, d)).toBeLessThan(.05)
    expect(Math.tan(slope)).toBeCloseTo(-.192 / .254, 2)
    const tread = .192 * ((126.37 - x) / .254 + 1)
    expect(y - base - tread).toBeGreaterThan(.8)
    expect(y - base - tread).toBeLessThan(1)
  })

  test('treads and collision keep their original extents', () => {
    expect(treads).toHaveLength(23)
    treads.slice(0, 22).forEach(([x, y, z, w, h, d], i) => {
      expect(x).toBeCloseTo(126.37 - i * .254)
      expect(y + h / 2).toBeCloseTo(base + .192 * (i + 1))
      expect([z, w, d]).toEqual([24.51, .258, 2.06])
    })
    expect(treads[22].slice(0, 6)).toEqual([119.4, base + 4.124, 23.78, 3.02, .2, 3.55])
    for (let i=0; i<22; i++) {
      const x=126.37 - .254*i, tread=base+(i+1)*.192
      const [outside, inside]=solids.slice(i*2,i*2+2)
      expect(outside.slice(0,5)).toEqual([x,23.445,.256,.111,0])
      expect(inside.slice(0,5)).toEqual([x,25.42,.256,.08,0])
      expect(outside[5]).toBeLessThan(base)
      expect(inside[5]).toBeCloseTo(tread+.75)
      for (const solid of [outside,inside]) expect(solid[6]).toBeCloseTo(tread+1.055)
    }
    expect(solids.slice(44)).toEqual([
      [117.96, 23.78, .14, 3.52, 0, base + 4, base + 5.36],
      [119.55, 22.08, 3.34, .13, 0, base + 4, base + 5.36],
      [121.15, 22.73, .12, 1.42, 0, base + 4, base + 5.36],
    ])
  })
})
