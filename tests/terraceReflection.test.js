import { expect, test } from 'vitest'
import { terraceTables, patioTrees } from '../src/terrace'
import { reflectionLayers, panelGrid } from '../src/terraceReflection'
import { hameetman } from '../src/hameetman'
import { isWindow, reflects } from '../src/glazing'
import { umbrellaOrange } from '../src/commons'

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
