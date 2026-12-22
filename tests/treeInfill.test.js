import { expect, test } from 'vitest'
import { scatterTrees } from '../src/treeInfill'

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
