import { afterEach, expect, test, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { tree, stemGeometry } from '../src/world/grounds/grove'
import { wilsonTrees } from '../src/world/wilson/wilsonGrove'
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

test('the Wilson sycamore measures approximately 40.7 inches at breast height', () => {
  const grove = []
  wilsonTrees(grove, () => {})
  const [, , kind, h, , , , width] = grove.find(([x, z]) => Math.hypot(x + 228, z + 105) < 2)
  const trunk = grow(kind)
  // Intersect the tapered stem at 4.5 ft above the 12 cm burial. Use
  // the neutral horizontal aspect before the small seeded variation.
  const y = (4.5 * .3048 + .12) / h
  const cross = []
  const v = i => trunk.p.slice(i * 3, i * 3 + 3)
  for (let i = 0; i < trunk.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const [x, a, z] = v(i + j), [u, b, w] = v(i + (j + 1) % 3)
      if (a >= y || b < y) continue
      const f = (y - a) / (b - a)
      cross.push([x + f * (u - x), z + f * (w - z)])
    }
  }
  const diameter = Math.max(...cross.flatMap(([x, z]) =>
    cross.map(([u, w]) => Math.hypot(x - u, z - w)))) * h * width
  expect(Math.abs(diameter - 40.7 * .0254)).toBeLessThan(.045)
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

test('only decorative twigs can fade between the pilot and the camera', () => {
  const g=stemGeometry(grow(3,true))
  const mark=g.getAttribute('twig')
  expect(mark.count).toBe(g.getAttribute('position').count)
  // Ray through the beaver over the footbridge hit both sides of one
  // decorative twig at triangle 542/547, 14 cm from the lens.
  for(const f of [542,547]) expect(mark.getX(f*3)).toBe(1)
  for(let i=0;i<mark.count;i+=3) {
    expect(mark.getX(i+1)).toBe(mark.getX(i))
    expect(mark.getX(i+2)).toBe(mark.getX(i))
    if (g.attributes.position.getY(i)<.23) expect(mark.getX(i)).toBe(0)
  }
  // Root skirt and five main forks of three sections, ten quads per section.
  const first=mark.array.indexOf(1)
  expect(first).toBe(300 + 5*3*10*6)
  expect(Math.max(...stemGeometry(grow(1)).attributes.twig.array)).toBe(0)
})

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
