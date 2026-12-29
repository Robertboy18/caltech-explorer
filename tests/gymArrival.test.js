import { Matrix4 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { gymFacade, gymPlaza } from '../src/braunPlaza'
import {
  glassLine,
  gymPitch,
  gymPoint,
  gymYaw,
  halfBay,
  gymBarrier,
  gymThreshold,
} from '../src/braunPlan'
import { gym } from '../src/braunGym'
import { court } from '../src/braunCourt'
import { grid } from './terrainFixture'

function canvas() {
  const context = new Proxy({}, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
}

afterEach(() => vi.unstubAllGlobals())

test('the divided lobby glazing spans the sidelights and keeps five clear thresholds', () => {
  const boxes = []
  gymFacade({ box: (...a) => boxes.push(a), quad() {}, cyl() {}, shape() {} }, 0)
  for (let bay = -2; bay <= 2; bay++) {
    const u = bay * gymPitch
    const [x, z] = gymPoint(u, 1.85)
    expect(gymThreshold({ x, z })).toBe(bay)
    expect(gymBarrier(x, z, 0, 0.24, 1.8)).toBe(false)
    const [X, Z] = gymPoint(u, glassLine)
    const rails = boxes.filter(([a, y, b, w]) =>
      Math.hypot(a - X, b - Z) < 0.1 && w >= 2 * halfBay && y > 0.3 && y < 2,
    )
    expect(rails.filter(([, y]) => y < 1)).toHaveLength(1)
    expect(rails.filter(([, y]) => y > 1.5)).toHaveLength(1)
  }
})

test('only the middle three entrances divide each door leaf into narrow panes', () => {
  const quads = []
  gymFacade({ box() {}, quad: (...a) => quads.push(a), cyl() {}, shape() {} }, 0)
  const s = Math.sin(gymYaw),
    c = Math.cos(gymYaw)
  const [X, Z] = gymPoint(0, 0)
  const local = ([x, y, z]) => [
    (x - X) * c - (z - Z) * s,
    y,
    (x - X) * s + (z - Z) * c,
  ]
  const span = (values) => [Math.min(...values), Math.max(...values)]
  const bars = quads
    .filter((q) => q[4] === '#292228' && q.slice(0, 4).every(([, y]) => y < 2.16))
    .map((q) => {
      const points = q.slice(0, 4).map(local)
      const [u, y, v] = [0, 1, 2].map((i) => span(points.map((p) => p[i])))
      const [a, b, d] = points
      // Counterclockwise in (u, y) faces out of the doorway.
      expect((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])).toBeGreaterThan(0)
      expect(v[1] - v[0]).toBeCloseTo(0)
      // In front of the dark glazing and behind the existing rails.
      expect(v[0]).toBeGreaterThan(glassLine)
      expect(v[1]).toBeLessThan(glassLine + 0.0185)
      return { u, y, v: v[0] }
    })
  expect(bars).toHaveLength(3 * 6)
  const near = (range, expected) => range.forEach((n, i) => expect(n).toBeCloseTo(expected[i]))
  for (let bay = -1; bay <= 1; bay++) {
    const u = bay * gymPitch
    const own = bars.filter((bar) => Math.abs((bar.u[0] + bar.u[1]) / 2 - u) < halfBay)
    const upright = own.filter(({ y }) => y[1] - y[0] > 1).sort((a, b) => a.u[0] - b.u[0])
    const level = own
      .filter(({ y }) => y[1] - y[0] < 0.1)
      .sort((a, b) => Math.round((a.y[0] - b.y[0]) * 100) || a.u[0] - b.u[0])
    expect(upright).toHaveLength(2)
    expect(level).toHaveLength(4)
    for (const [i, k] of [-1, 1].entries()) {
      near(upright[i].u, [u + k * 0.45 - 0.0155, u + k * 0.45 + 0.0155])
      near(upright[i].y, [0.26, 2.12])
    }
    for (const [i, bar] of level.entries()) {
      const h = i < 2 ? 1 : 1.4
      near(bar.u, i % 2 ? [u, u + 0.9] : [u - 0.9, u])
      near(bar.y, [h - 0.0155, h + 0.0155])
      // Crossing bars sit on separate planes.
      for (const post of upright) expect(Math.abs(bar.v - post.v)).toBeGreaterThan(0.001)
    }
  }
})

test('the central welcome mat hugs the sloping apron without blocking the return', () => {
  canvas()
  const ground = grid.elevation
  const quads = []
  const b = { box() {}, cyl() {}, shape() {}, quad: (...args) => quads.push(args) }
  const scene = {
    add(m) {
      m.geometry.dispose()
      m.material.map.dispose()
      m.material.dispose()
    },
  }
  gymPlaza(scene, b, ground, ground(-185, 407) - 0.057)
  const [X, Z] = gymPoint(0, 2.5)
  const mat = quads.find(([a, b, c, d]) =>
    [a, b, c, d].every(([x, , z]) => Math.hypot(x - X, z - Z) < 1.8),
  )
  expect(mat).toBeDefined()
  const [a, , c] = mat
  const middle = a.map((v, i) => (v + c[i]) / 2)
  for (const [x, y, z] of [...mat.slice(0, 4), middle]) {
    expect(y - ground(x, z)).toBeGreaterThan(0)
    expect(y - ground(x, z)).toBeLessThan(0.03)
  }
  expect(Math.hypot(a[0] - c[0], a[2] - c[2])).toBeGreaterThan(2)
  expect(gymBarrier(X, Z, 0, 0.24, 1.8)).toBe(false)
})

test('two glazed gallery banks share the backboard batch above the end doors', () => {
  canvas()
  const room = gym()
  try {
    const batch = room.scene.getObjectByName('box glass')
    const m = new Matrix4()
    const banks = []
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, m)
      const [x, y, z] = m.elements.slice(12, 15)
      if (y > 4 && Math.abs(z - court.center - court.halfDepth) < 0.25) {
        expect(Math.abs(m.elements[0])).toBeGreaterThan(3.9)
        banks.push(Math.sign(x))
      }
    }
    expect(banks.sort()).toEqual([-1, 1])
  } finally {
    room.dispose()
  }
})
