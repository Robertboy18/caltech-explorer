import { afterEach, test, expect, vi } from 'vitest'
import { libraryFloor } from '../src/world/fairchild/fairchildFloor'

// Record the drawing commands rather than rasterizing them.
const log = vi.hoisted(() => ({ ops: [] }))
vi.mock('../src/interiors/roomKit', () => ({
  painted: (w, h, draw) => {
    draw(document.createElement('canvas').getContext('2d'), w, h)
    return null
  },
}))
vi.mock('../src/interiors/roomDetails', () => ({
  pool: (c, x, z, rx, rz, style) => log.ops.push({ kind: 'pool', x, z, rx, rz, style }),
}))

afterEach(() => vi.unstubAllGlobals())

function draw(level) {
  log.ops = []
  const context = new Proxy(
    {
      fillRect(x, z, w, d) {
        log.ops.push({ kind: 'rect', x, z, w, d, style: this.fillStyle })
      },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      createPattern: () => 'weave',
    },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  libraryFloor({ random: () => 0.5, contacts: [], seats: [], scene: { add() {} } }, level, [])
  return log.ops
}

const honey = '#b2915c',
  seam = '#5a412618',
  edge = '#3f3024b8',
  landing = '#cfc0a2',
  mat = '#404344',
  light = '#ffe6b524'

test('the lobby is a broad honey floor with faint seams and no pale square grid', () => {
  const ops = draw(1)
  expect(ops).toContainEqual({ kind: 'rect', x: -7.54, z: -3.92, w: 15.08, d: 8.49, style: honey })
  expect(ops.map((o) => o.style)).not.toContain('#c5bba8')
  const seams = ops.filter((o) => o.style === seam)
  expect(seams.length).toBeGreaterThan(0)
  expect(seams.length).toBeLessThan(14)
  for (const o of seams) expect(Math.min(o.w, o.d)).toBeLessThanOrEqual(0.012)
})

test('a thin dark edge leads to the paler stair landing', () => {
  const ops = draw(1)
  const strip = ops.find((o) => o.style === edge && o.d < 0.1)
  const pale = ops.find((o) => o.style === landing)
  expect(strip).toBeDefined()
  expect(pale.z).toBeCloseTo(strip.z + strip.d)
  expect(pale.z + pale.d).toBeCloseTo(4.57)
  expect(Math.abs(pale.x)).toBeLessThanOrEqual(2.2)
})

test('both entrance mats are painted over the light pools and mottling', () => {
  const ops = draw(1)
  const mats = ops.filter((o) => o.style === mat)
  expect(mats.map((o) => [o.x, o.z, o.w, o.d])).toEqual([
    [-7.5, -1.29, 1.356, 2.58],
    [7.5, -1.29, -1.356, 2.58],
  ])
  const lights = ops.filter((o) => o.style === light)
  expect(lights).toHaveLength(9)
  expect(ops.indexOf(mats[0])).toBeGreaterThan(ops.lastIndexOf(lights.at(-1)))
})

test('the lobby texture is stable and low cost', () => {
  const first = draw(1)
  expect(draw(1)).toEqual(first)
  expect(first.filter((o) => o.kind === 'pool').length).toBeLessThan(70)
})

test.each([0, 2, 3])('leave floor %i without the lobby finish', (level) => {
  const styles = draw(level).map((o) => o.style)
  for (const style of [honey, seam, edge, landing, light]) expect(styles).not.toContain(style)
})

test('the stair stone starts at its opening, continues beneath the first nosing and has joints', () => {
  const ops = draw(1)
  const sill = ops.find((o) => o.style === edge && o.d < 0.1)
  expect(sill.z).toBeGreaterThan(3.9)
  expect(sill.z).toBeLessThan(4.5)
  const slabs = ops.filter((o) => o.style === landing)
  expect(slabs.some((o) => o.z <= 4.57 && o.z + o.d > 4.8)).toBe(true)
  expect(
    ops.filter(
      (o) => o.kind === 'rect' && o.w < 0.03 && o.z >= 4 && o.d >= 0.7 && Math.abs(o.x) < 2.2,
    ).length,
  ).toBeGreaterThanOrEqual(4)
})
