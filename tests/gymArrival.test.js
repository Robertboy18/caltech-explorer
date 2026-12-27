import { Matrix4 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { gymFacade, gymPlaza } from '../src/braunPlaza'
import { glassLine, gymPitch, gymPoint, halfBay, gymBarrier, gymThreshold } from '../src/braunPlan'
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
