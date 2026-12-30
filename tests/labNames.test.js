import { expect, test, vi } from 'vitest'
import { Scene } from 'three'
import { entranceLetters } from '../src/entranceLetters'
import { houses } from '../src/housePortals'

test('the incised South House names share the lettering sheet and face Olive Walk', () => {
  const rows = []
  const ctx = { fillText(text) { rows.push([text, this.font, this.fillStyle]) } }
  const scene = new Scene()
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(scene, [{ code: '057', base: -1 }, { code: '059', base: -2 }], () => 0)
  } finally {
    vi.unstubAllGlobals()
  }
  expect(scene.children).toHaveLength(1)
  for (const line of ['FLEMING', 'HOVSE', '1931', 'RICKETTS HOVSE']) {
    const found = rows.filter(([text]) => text === line)
    expect(found).toHaveLength(1)
    expect(found[0][1]).toMatch(/px serif$/)
  }
  const p = scene.children[0].geometry.getAttribute('position')
  for (const [code, base, heights, depth] of [
    ['057', -1, [5.17, 4.93, 4.68], .403],
    ['059', -2, [4.573], .258],
  ]) {
    const { center, face } = houses[code]
    const starts = Array.from({ length: p.count / 4 }, (_, j) => j * 4).filter(i =>
      Math.abs(p.getX(i) - center) < 1 && Math.abs(p.getZ(i) - face) < .6)
    expect(starts).toHaveLength(heights.length)
    for (const [row, i] of starts.entries()) {
      expect(p.getX(i)).toBeGreaterThan(p.getX(i + 1))
      expect((p.getX(i) + p.getX(i + 1)) / 2).toBeCloseTo(center, 4)
      expect((p.getY(i) + p.getY(i + 2)) / 2 - base).toBeCloseTo(heights[row], 2)
      expect(face - p.getZ(i)).toBeGreaterThan(depth + .005)
      expect(face - p.getZ(i)).toBeLessThan(depth + .017)
    }
  }
})

test('Cherng reads on the right wood flank and Gates beside the smaller stair', () => {
  const scene = new Scene()
  const rows = []
  const ctx = { fillText: (line, x, y) => rows.push([line, x, y]) }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(
      scene,
      [
        { code: '078', base: 3 },
        { code: '044', base: -1.311 },
      ],
      () => 0,
    )
  } finally {
    vi.unstubAllGlobals()
  }
  expect(scene.children).toHaveLength(1)
  const p = scene.children[0].geometry.getAttribute('position')
  const a = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
  const east = a.filter(
    ([x, y, z]) => x > 57.99 && x < 58.03 && z > -77.3 && z < -74.55 && y > 4.1 && y < 5.2,
  )
  const south = a.filter(
    ([x, y, z]) => x > 92.4 && x < 94.9 && z > 75.91 && z < 75.98 && y > -0.15 && y < 0.5,
  )
  expect(east).toHaveLength(4)
  expect(south).toHaveLength(8)
  expect(Math.min(...south.map(p=>p[0]))).toBeGreaterThan(91.405+1.49+.135)
  expect(south[0][1]).toBeGreaterThan(south[6][1])
  expect(east[0][2]).toBeGreaterThan(east[1][2])
  for (const i of [0, 4]) expect(south[i][0]).toBeLessThan(south[i + 1][0])
  for (const sign of [
    ['ANDREW & PEGGY CHERNG', 'DEPARTMENT OF', 'MEDICAL ENGINEERING'],
    ['GATES · THOMAS', 'LABORATORY OF ENGINEERING'],
  ]) {
    const cursors = sign.map((t) => rows.find(([s]) => t === s))
    for (const row of cursors) expect(row).toBeDefined()
    for (let i = 1; i < cursors.length; i++) {
      expect(cursors[i][1]).toBeCloseTo(cursors[0][1])
      expect(cursors[i][2]).toBeGreaterThan(cursors[i - 1][2])
    }
  }
})
