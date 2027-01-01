import { expect, test } from 'vitest'
import { scatterTrees, mallPalms } from '../src/world/grounds/treeInfill'

test('inferred trees use the same sites as the full-sized terrain without a canvas', () => {
  const sites = []
  const next = scatterTrees((...args) => sites.push(args))
  expect(sites).toHaveLength(1934)
  expect(sites[0]).toEqual([586.6707236769939, -566.5781043966199, 0, 12.790721552349032])
  expect(sites.at(-1)).toEqual([249.52812817391384, 255.79151760590798, 0, 7.4500593507895525])
  // Named groves and the rest of campus consume the following sequence.
  expect(next).toBe(909160960)
})

test('rejecting a potential site at runtime leaves later heights and species unchanged', () => {
  const a = [],
    b = []
  scatterTrees((...p) => a.push(p))
  scatterTrees((x, ...p) => {
    if (x > 0) b.push([x, ...p])
  })
  expect(b).toEqual(a.filter(([x]) => x > 0))
})

test('the lawn by Hall stays open without shifting the palms that follow', () => {
  let next = 0
  const sites = []
  mallPalms(
    (...p) => sites.push(p),
    () => ++next / 20,
  )
  expect(next).toBe(9)
  expect(sites.some(([x, z]) => x === -26 && z === 76)).toBe(false)
  expect(sites.at(-1)).toEqual([-26, 108, 1, 16.15])
  expect(sites.map(([x, z]) => [x, z])).toEqual([
    [-96, 76],
    [-82, 76],
    [-68, 76],
    [-54, 76],
    [-54, 108],
    [-40, 76],
    [-40, 108],
    [-26, 108],
  ])
})

test('the vacated planting slot still excludes the second allée and occupies its original sequence position', () => {
  const sequence = []
  mallPalms(
    (...p) => sequence.push(p),
    () => 0,
    (...p) => sequence.push([...p, 'reserve']),
  )
  expect(sequence).toHaveLength(9)
  expect(sequence[7]).toEqual([-26, 76, 1, 13, 'reserve'])
  expect(sequence[8]).toEqual([-26, 108, 1, 13])
})
