import { test, expect } from 'vitest'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

const L = 11 * 5.85
const middle = L / 2

// Record the parts in the doorway bay, below the first upper window.
function doorway(i = 0) {
  const parts = []
  const keep = (u, v, w, h, color, triangles) => {
    if (Math.abs(u - middle) < 2 && v < 3.1 && w < 4) parts.push({ u, v, w, h, color, triangles })
  }
  oliveLabFace(
    { code: '045', h: 12 },
    i,
    L,
    (u, v, w, h, d, color) => keep(u + w / 2, v + h / 2, w, h, color, 2),
    (u, v, w, h, d, t, color) => keep(u, v, w, h, color, 12),
  )
  return parts
}

test('the main Guggenheim door stays low cost and has no glazing', () => {
  const parts = doorway()
  expect(parts.length).toBeGreaterThan(0)
  expect(parts.reduce((sum, p) => sum + p.triangles, 0)).toBeLessThan(550)
  for (const glass of ['#333842', '#494b4e'])
    expect(parts.some((p) => p.color === glass)).toBe(false)
})

test('paired leaves keep the opening and carry one grille each at 2.12m', () => {
  const parts = doorway()
  expect(parts.some((p) => p.w === 1.95 && p.h === 2.64)).toBe(true)
  const grilles = parts.filter((p) => p.color === '#11100f' && p.w === 0.4)
  expect(grilles).toHaveLength(2)
  for (const g of grilles) expect(g.v).toBeCloseTo(2.12)
})
