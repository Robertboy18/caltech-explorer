import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import * as T from 'three'
import { entranceLetters } from '../src/world/grounds/entranceLetters'

const painted = []
beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: () => {
      const context = {
        fillText(text) {
          painted.push({ text, align: this.textAlign, font: this.font })
        },
      }
      return { getContext: () => context }
    },
  })
})
afterAll(() => vi.unstubAllGlobals())

// One quad per label, in painting order for these single-row labels.
function placements() {
  painted.length = 0
  const scene = new T.Scene()
  const buildings = [{ code: '030', base: 2 }, { code: '032', base: 3 }]
  entranceLetters(scene, buildings, () => 0)
  const { geometry, material } = scene.getObjectByName('Entrance lettering')
  const position = geometry.attributes.position, uv = geometry.attributes.uv
  return (text) => {
    // Find the quad whose atlas rectangle belongs to this word.
    const rect = { 1966: [1064, 72], CRELLIN: [1144, 168], CHURCH: [1320, 168] }[text]
    for (let i = 0; i < position.count; i += 4) {
      const u = uv.getX(i) * material.map.image.width
      const v = (1 - uv.getY(i + 2)) * material.map.image.height
      if (Math.abs(u - rect[0]) > .5 || Math.abs(v - 208) > .5) continue
      const corners = [0, 1, 2, 3].map(k => new T.Vector3().fromBufferAttribute(position, i + k))
      const [a, b, c] = corners
      return {
        center: a.clone().add(c).multiplyScalar(.5),
        width: a.distanceTo(b),
        height: b.distanceTo(c),
        normal: b.clone().sub(a).cross(c.clone().sub(a)).normalize(),
      }
    }
  }
}

function expectAt(quad, x, y, z, facing) {
  expect(quad).toBeDefined()
  expect(quad.center.x).toBeCloseTo(x, 3)
  expect(quad.center.y).toBeCloseTo(y, 3)
  expect(quad.center.z).toBeCloseTo(z, 3)
  expect(quad.normal.z).toBeCloseTo(facing)
}

test('1966 faces south from the polished return on #032', () => {
  const quad = placements()('1966')
  expectAt(quad, -68.08, 4.7, 99.462, 1)
  const row = painted.find(p => p.text === '1966')
  expect(row.font).toBe('33px serif')
  // Serif digits advance half an em each.
  const textWidth = 2 * 33 * quad.width / 72
  expect(textWidth).toBeGreaterThanOrEqual(.55)
  expect(textWidth).toBeLessThanOrEqual(.64)
})

test('Crellin east and Church west sit on their north-facing plates on Calder bridge', () => {
  const find = placements()
  for (const [name, x] of [['CRELLIN', -109.36], ['CHURCH', -116.16]]) {
    const quad = find(name)
    expectAt(quad, x, 3.8, 19.225, -1)
    expect(quad.width).toBeLessThan(.39)
    expect(quad.height).toBeLessThan(.13)
    expect(painted.filter(p => p.text === name)).toHaveLength(1)
  }
})
