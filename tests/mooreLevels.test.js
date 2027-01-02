import { expect, test } from 'vitest'
import { mooreDeck, mooreHeight, moorePeak, mooreReceiver, mooreTiles } from '../src/world/moore/mooreRoof'

const ridge = -220.3
const minus = (a, b) => a.map((v, i) => v - b[i])
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const normal = ([a, b, c]) => cross(minus(b, a), minus(c, a))

function build() {
  const quads = []
  const boxes = []
  mooreTiles({
    quad(...args) {
      quads.push(args.slice(0, 4))
    },
    box(...args) {
      boxes.push(args)
    },
  })
  return {
    boxes,
    points: quads.flat(),
    triangles: quads.flatMap(([a, b, c, d]) => [
      [a, b, c],
      [a, c, d],
    ]),
  }
}

test('Moore levels follow the LA-B23 section', () => {
  expect(mooreDeck).toBe(17.28)
  expect(moorePeak).toBe(23.5)
  expect(mooreHeight(55.88, -227.2)).toBeCloseTo(20.88)
  expect(mooreReceiver).toEqual({ x: 80.1, z: -240.1, foot: 19.1 })
  for (const x of [38.5, 55.88, 73.1]) {
    expect(mooreHeight(x, ridge)).toBeCloseTo(22.93)
    for (const side of [-1, 1])
      expect(mooreHeight(x, ridge + side * 0.5)).toBeCloseTo(22.86 - 0.332 * 0.5)
  }
  for (const z of [-226.9, -213.7]) expect(mooreHeight(55.88, z)).toBeCloseTo(20.67, 2)
  for (const x of [38.4, 73.3]) {
    expect(mooreHeight(x, ridge + 1)).toBeCloseTo(22.528)
  }
  // The survey separates the sloped west hood from the open east terrace.
  expect(mooreHeight(38.4, -216)).toBeCloseTo(14.815, 2)
  expect(mooreHeight(73.3, -216)).toBe(12.57)
  expect(mooreHeight(38.4, -218.17)).toBe(mooreDeck)
  expect(mooreHeight(73.3, -218.195)).toBe(mooreDeck)
})

test('Moore tile stays on the south wing and leaves the other wings flat', () => {
  const { points } = build()
  const range = (axis) => [
    Math.min(...points.map((p) => p[axis])),
    Math.max(...points.map((p) => p[axis])),
  ]
  const [left, right] = range(0)
  const [low, high] = range(1)
  const [north, south] = range(2)
  expect(left).toBeCloseTo(38.4)
  expect(right).toBeCloseTo(73.3)
  expect(low).toBe(mooreDeck)
  expect(high).toBeCloseTo(22.86)
  expect(north).toBeGreaterThan(-227.32)
  expect(south).toBeLessThan(-213.39)
  for (const [x, z] of [
    [30, -235],
    [30, -218],
    [84, -218],
    [76, ridge],
    [39.2, -227.2],
  ])
    expect(mooreHeight(x, z)).toBe(mooreDeck)
  expect(mooreHeight(55.88, -213.45)).toBe(17.76) // raised parapet
  expect(mooreHeight(55.88, -213.699)).toBe(17.76)
})

test('Moore upper walls and tile close down to the deck', () => {
  const { triangles } = build()
  const key = (p) => p.map((v) => v.toFixed(4)).join()
  const edges = new Map()
  // Even the short returns at either end must face outside the gable.
  for (const triangle of triangles) {
    const face = normal(triangle)
    expect(Math.hypot(...face) / 2).toBeGreaterThan(1)
    const [x, y, z] = triangle[0].map((v, i) => (v + triangle[1][i] + triangle[2][i]) / 3)
    if (Math.abs(face[1]) < 1e-8) {
      const sample = (sign) =>
        mooreHeight(x + sign * 0.04 * Math.sign(face[0]), z + sign * 0.04 * Math.sign(face[2]))
      expect(sample(-1)).toBeGreaterThan(y)
      // The north edge rests against the additional clerestory wall.
      if(Math.abs(z+226.9)<.001) {
        expect(face[2]).toBeLessThan(0)
        expect(sample(1)).toBeCloseTo(20.88,2)
      } else expect(sample(1)).toBeLessThan(sample(-1))
    } else expect(face[1]).toBeGreaterThan(0)
    triangle.forEach((a, i) => {
      const b = triangle[(i + 1) % 3]
      const name = `${key(a)}>${key(b)}`
      expect(edges.has(name)).toBe(false)
      edges.set(name, [a, b])
    })
  }
  const open = [...edges.values()].filter(([a, b]) => !edges.has(`${key(b)}>${key(a)}`))
  // Only the base ring is unpaired, and it rests on the deck.
  for (const p of open.flat()) expect(p[1]).toBe(mooreDeck)
  const length = open.reduce((sum, [a, b]) => sum + Math.hypot(...minus(b, a)), 0)
  expect(length).toBeCloseTo(2 * (34.9 + 13.2))
})

test('Moore roof contact matches the drawn tile and cap', () => {
  const { boxes, triangles } = build()
  const slopes = triangles.filter((t) => normal(t)[1] > 0.01)
  expect(slopes).toHaveLength(16)
  for (const [a, b, c] of slopes)
    for (const [u, v, w] of [
      [0.6, 0.3, 0.1],
      [0.1, 0.6, 0.3],
      [0.3, 0.1, 0.6],
      [0.34, 0.33, 0.33],
    ]) {
      const [x, y, z] = a.map((n, i) => n * u + b[i] * v + c[i] * w)
      expect(mooreHeight(x, z)).toBeCloseTo(y, 5)
    }
  expect(boxes).toHaveLength(1)
  const [x, y, z, w, h, d] = boxes[0]
  expect(z).toBe(ridge)
  expect(d).toBeLessThan(0.3)
  expect(x - w / 2).toBeCloseTo(38.4)
  expect(x + w / 2).toBeCloseTo(73.3)
  expect(y + h / 2).toBeCloseTo(22.93)
  // The long cap edges sit in the tile rather than hovering over it.
  expect(y - h / 2).toBeLessThan(22.86 - (0.332 * d) / 2)
})

test('Moore dish contact covers the aperture and clears the tile', () => {
  const { x, z, foot } = mooreReceiver
  // The feed cap tops out 4.295 metres above the mount.
  expect(moorePeak).toBeGreaterThan(foot + 4.295)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const at = (r) => mooreHeight(x + r * Math.cos(a), z + r * Math.sin(a))
    for (const r of [0, 1.5, 3, 3.17]) expect(at(r)).toBe(moorePeak)
    expect(at(3.19)).toBe(mooreDeck)
  }
})

test('the two service rooms stay on the flat parts of the Moore roof', () => {
  for (const x of [35, 75]) expect(mooreHeight(x, -224)).toBeCloseTo(20.22)
  expect(mooreHeight(28.55, -231.1)).toBeCloseTo(19.12)
})
