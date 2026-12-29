import { afterEach, expect, test, vi } from 'vitest'
import { Batch } from '../src/build'
import { tree } from '../src/grove'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test.each([
  ['broadleaf', 3, 0.084, 60 + 8 * (10 + 16)],
  ['palm', 1, 0.33, 88],
])('%s has a continuous trunk at the bend visible from the ground', (_, kind, y, limit) => {
  const trunk = grow(kind)
  // Pick edges at the join, allowing for tilted sections on either
  // side of it. Every outward face must have a reversed neighbour.
  const edges = []
  const p = (i) => Array.from(trunk.p.slice(i * 3, i * 3 + 3))
  for (let i = 0; i < trunk.count; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = p(i + j),
        b = p(i + ((j + 1) % 3))
      if (Math.abs(a[1] - y) > 0.01 || Math.abs(b[1] - y) > 0.01) continue
      const key = (v) => v.map((n) => Math.round(n * 1e6)).join(',')
      edges.push([key(a), key(b)])
    }
  expect(edges.length).toBeGreaterThanOrEqual(12)
  for (const [a, b] of edges) expect(edges.filter(([u, v]) => u === b && v === a)).toHaveLength(1)
  expect(trunk.count / 3).toBeLessThanOrEqual(limit)
})

function grow(kind, forked = false) {
  stubRoomCanvas()
  const make = document.createElement
  document.createElement = () => {
    const canvas = make()
    canvas.getContext('2d').quadraticCurveTo = () => {}
    return canvas
  }
  const trunk = new Batch()
  let seed = 837
  const { material, geometry } = tree(
    trunk,
    kind,
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    false,
    forked,
  )
  material.map.dispose()
  material.dispose()
  geometry.dispose()
  return trunk
}

test.each([true, 'olive'])(
  'the flared base of a forked tree (%s) meets the ground as a closed skirt',
  (forked) => {
    const trunk = grow(0, forked)
    const key = (v) => v.map((x) => Math.round(x * 1e5)).join(',')
    const p = (i) => Array.from(trunk.p.slice(i * 3, i * 3 + 3))
    // At the outside of the root flare the only uncovered edges should be buried.
    const outer = (v) => Math.hypot(v[0], v[2]) > 0.059
    const edges = []
    for (let i = 0; i < trunk.count; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = p(i + j),
          b = p(i + ((j + 1) % 3))
        if ((!outer(a) && !outer(b)) || Math.min(a[1], b[1]) > 0.01) continue
        edges.push([key(a), key(b), a[1], b[1]])
      }
    const free = edges.filter(([a, b]) => !edges.some(([x, y]) => x === b && y === a))
    expect(free.length).toBeGreaterThanOrEqual(7)
    expect(Math.max(...free.flatMap((e) => e.slice(2)))).toBeLessThan(-0.01)
  },
)
