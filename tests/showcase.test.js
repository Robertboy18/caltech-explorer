import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Color, Matrix4, Vector3 } from 'three'
import { market } from '../src/world/hameetman/market'
import { serviceLine } from '../src/world/hameetman/storeLobby'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

function display() {
  const kit = roomKit(51, { smallParts: true })
  const pieces = []
  try {
    market(kit)
    kit.finish(kit.scene)
    const mesh = kit.scene.getObjectByName('small oval matte')
    const matrix = new Matrix4(), scale = new Vector3(), color = new Color()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
      if (y < 1.22 || x < 1.9 || x > 3.4 || z < -3.7 || z > -2.96) continue
      mesh.getColorAt(i, color)
      scale.setFromMatrixScale(matrix)
      pieces.push({ x,y, depth: scale.z, tint: color.getHexString() })
    }
  } finally {
    kit.dispose()
  }
  // The label sheet faces -Z. In the queue the left tray is at larger X.
  return { left: pieces.filter(p => p.x > 2.9), right: pieces.filter(p => p.x < 2.4) }
}

test('each top tray has its own folding pattern, four claws and four croissants', () => {
  const { left, right } = display()
  const claws = rows => rows.filter(p=>p.y>1.45 && p.depth>.16)
  const folds = rows => rows.filter(p=>p.y>1.45 && p.depth>.05 && p.depth<.056)
  expect(claws(left)).toHaveLength(4)
  expect(folds(left)).toHaveLength(0)
  expect(claws(right)).toHaveLength(0)
  expect(folds(right)).toHaveLength(4 * 7)
})

test('the chocolate and blueberry muffin trays each show six matching cakes', () => {
  const { left, right } = display()
  function muffins(rows) {
    const tops = rows.filter(p=>p.y<1.42 && p.depth>.13)
    expect(tops).toHaveLength(6)
    const tints = new Set(tops.map(p=>p.tint))
    expect(tints.size).toBe(1)
    return tops[0].tint
  }
  // The blueberry muffin has a light gold crumb. The right tray has cocoa.
  expect(muffins(left)).toBe('d89854')
  expect(muffins(right)).toBe('70402a')
})

test('the menu stand does not mask the order sign from the queue markers', () => {
  const kit = roomKit(51, { smallParts: true })
  try {
    const panels = [], capture = (...args) => panels.push(args)
    market({ ...kit, panel: capture })
    const sign = panels.find(([,y,z,w]) => z < -3.7 && z > -3.8 && y < 1 && w > .85)
    expect(sign).toBeDefined()
    const menus = []
    serviceLine({ ...kit, panel: (...args) => menus.push(args) }, () => {})
    const menu = menus.find(([,y,z]) => y > 1 && z < -4 && z > -6)
    expect(menu).toBeDefined()
    // Facing the counter, the stand is to the left at larger room x.
    const [x,,z,w] = sign, [u,,v,d] = menu
    for (const start of [-8.9, -6.3]) {
      const t = (v-start)/(z-start)
      expect(t).toBeGreaterThan(0)
      expect(t).toBeLessThan(1)
      expect(3.51+(x+w/2-3.51)*t).toBeLessThan(u-d/2-.02)
    }
  } finally {
    kit.dispose()
  }
})
