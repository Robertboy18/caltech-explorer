import { expect, test } from 'vitest'
import { terrace, terraceTables, patioTrees } from '../src/world/hameetman/terrace'
import { reflectionLayers, panelGrid } from '../src/materials/terraceReflection'
import { hameetman } from '../src/world/hameetman/hameetman'
import { isWindow, reflects } from '../src/materials/glazing'
import { patioTeak, table, umbrellaOrange } from '../src/world/grounds/commons'
import { metalTable } from '../src/world/grounds/metalTable'

test('covered and open terrace sets share the same light teak without siding joints', () => {
  const palettes = []
  terrace({
    table(x, z, angle, palette) { palettes.push(palette) },
    shade() {},
    chair(x, z, angle, palette) { palettes.push(palette) },
  })
  expect(palettes).toHaveLength(5 * terraceTables.length)
  expect(patioTeak).toEqual(['#ae845b', '#bc8c5d', '#c59961', '#cfa26f'])
  expect(palettes.every(palette => palette === patioTeak)).toBe(true)
  expect(new Set(patioTeak.map(reflects))).toEqual(new Set([21]))
  expect(reflects('#874e3e')).toBe(2)
})

test('round, square and slatted outdoor sets use teak on tops, chairs and frames', () => {
  const colors = new Set()
  const batch = {
    box(...args) { colors.add(args[6]) },
    cyl(...args) { colors.add(args[5]) },
  }
  for (const slats of [false, true, 'round']) table(batch, 0, 0, 0, 4, false, slats)
  for (const square of [false, true]) metalTable(batch, () => 0, 0, 0, square)
  expect(colors).toEqual(new Set(patioTeak))
})

test('terrace fabric and rainscreen have distinct finishes without window lights', () => {
  const finishes = [umbrellaOrange, '#f8f7f2', '#92babc'].map(reflects)
  expect(new Set(finishes).size).toBe(3)
  for (const finish of finishes) {
    expect(finish).toBeGreaterThan(0)
    expect(isWindow(finish)).toBe(false)
  }
})

test('the two reflected rows reuse the occupied tables and tree wells within the strip bounds', () => {
  const layers = reflectionLayers()
  expect(layers).toHaveLength(2)
  expect(layers.flatMap((row) => row.tables)).toHaveLength(terraceTables.length)
  for (const t of terraceTables) {
    const row = layers.find((r) => r.tables.includes(t))
    expect(Math.abs(row.x - t[0])).toBeLessThan(5)
    expect(t[1]).toBeGreaterThan(22)
    expect(t[1]).toBeLessThan(68)
  }
  for (const t of patioTrees) expect(layers.flatMap((row) => row.trees)).toContain(t)
  expect(layers.every((row) => row.tables.some((t) => t[2]))).toBe(true)
})

test('the façade has no raised joint boxes at the roof or across glazing', () => {
  const boxes = []
  const mock = {
    box(...args) {
      boxes.push(args)
    },
    quad() {},
    tread() {},
    cyl() {},
  }
  hameetman(mock, { base: 1.26 }, null)
  expect(boxes.filter(([, y, , , , , color]) => color === '#dedbd2' && y > 1.26 + 4)).toHaveLength(
    0,
  )
  expect(panelGrid).toEqual({ start: 4.12, step: 1.23, width: 3.28 })
})

test('the sheltered stair has a square concrete seat beside the bin and a clear way past', async () => {
  const { hameetmanPassage } = await import('../src/world/hameetman/hameetman')
  const boxes = [], contacts = [], panels = []
  hameetmanPassage({
    box: (...a) => boxes.push(a),
    quad: (...a) => panels.push(a),
    contacts:{box: (...a) => contacts.push(a)},
  }, 0)
  const seat = contacts.find(([x,z])=> x > 147 && x < 148.5 && z > 62 && z < 64)
  expect(seat).toBeDefined()
  expect(seat[0] - seat[2]/2).toBeGreaterThan(147)
  expect(seat[6]).toBeLessThan(0.85)
  expect(boxes.filter(([x,,z])=>Math.abs(x-seat[0])<.48 && Math.abs(z-seat[1])<.4).length).toBeGreaterThanOrEqual(4)
  expect(panels.filter(([, , , , c])=>c==='#bca982')).toHaveLength(17)
})
