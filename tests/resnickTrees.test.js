import { expect, test } from 'vitest'
import { inside } from '../src/gameplay/geo'
import { treeBatches } from '../src/world/grounds/grove'
import { wilsonWall } from '../src/world/resnick/resnickPlan'
import { wilsonCanopy, wilsonTrees } from '../src/world/wilson/wilsonGrove'
import data from '../public/data/campus.json'
import { entryTrees } from '../src/world/kerckhoff/kerckhoffEntry'

test('two Wilson trees flank the Kerckhoff stairs and stay out of both approaches',()=>{
  const trees=[],shade=[],pits=[]
  entryTrees(trees,(...p)=>shade.push(p),(...p)=>pits.push(p))
  expect(trees).toHaveLength(2)
  expect(shade).toHaveLength(2)
  expect(pits).toHaveLength(2)
  for(const [i,[x,z,,h,,,,spread]] of trees.entries()){
    expect(x).toBeLessThan(-214.8)
    expect(x).toBeGreaterThan(-217)
    expect(z).toBeCloseTo(i?70.23:58.45,0)
    expect(h).toBeGreaterThan(i?6:9)
    expect(h).toBeLessThan(i?8:11)
    expect(spread).toBeGreaterThan(0)
    expect(pits[i].slice(0,2)).toEqual([x,z])
    expect(shade[i].slice(0,2)).toEqual([x,z])
  }
})

function plant() {
  const trees = [], shade = []
  wilsonTrees(trees, (...disk) => shade.push(disk))
  return { trees, shade }
}

test('the large sycamore stands behind the curved lettering, clear of the stairs', () => {
  const { trees } = plant()
  const island = trees.filter(([x, z]) => inside(data.surfaces[467][1], x, z))
  expect(island).toHaveLength(1)
  const [[x, z, , height]] = island
  expect(Math.hypot(x + 228.5, z + 104.4)).toBeLessThan(2)
  expect(height).toBeGreaterThan(21)
  expect(height).toBeLessThan(26)
  expect(wilsonWall(x, z, 1.5)).toBe(false)
  expect(z).toBeGreaterThan(-106)
})

test('only the island sycamore has pale bark and a lower canopy above the sign', () => {
  const { trees } = plant()
  const matching = trees.filter(([x, z]) => wilsonCanopy(x, z))
  expect(matching).toHaveLength(1)
  const [[x, z, species]] = matching
  expect(species).toBe(3)
  expect(inside(data.surfaces[467][1], x, z)).toBe(true)
  const { height, offset, bark, leaf } = wilsonCanopy(x, z)
  expect(height + offset).toBeCloseTo(1)
  expect(offset).toBeLessThan(0)
  expect(Math.min(...bark)).toBeGreaterThan(Math.max(...leaf))
  expect(wilsonCanopy(x, z + 1)).toBeUndefined()
})

test('street trees use surveyed beds, separate shade and seeded batches away from both sidewalks', () => {
  const { trees, shade } = plant()
  // The existing -227, -87 planting keeps its random slot.
  for (const [x, z] of trees) expect(Math.hypot(x + 227, z + 87)).toBeGreaterThan(1)
  expect(shade.map(([x, z]) => [x, z])).toEqual(trees.map(([x, z]) => [x, z]))
  const street = trees.filter(([x]) => x < -239)
  expect(street.filter(([x]) => x < -250).length).toBeGreaterThanOrEqual(3)
  expect(street.filter(([x]) => x > -250).length).toBeGreaterThanOrEqual(3)
  for (const [x, z, , h, , , , spread] of trees) {
    expect([441,442,467,468,732].some(i => inside(data.surfaces[i][1], x, z))).toBe(true)
    const root = h * spread * .04
    for (const i of [20,72,119,740]) {
      const [path, width] = data.paths[i]
      for (let j = 1; j < path.length; j++) {
        const [a, b] = path[j - 1], dx = path[j][0] - a, dz = path[j][1] - b
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz)/(dx*dx + dz*dz)))
        expect(Math.hypot(a + t * dx - x, b + t * dz - z), String([i,x,z])).toBeGreaterThan(width / 2 + root)
      }
    }
  }
  for (const { list, forked } of treeBatches(trees, () => true)) {
    expect(forked).toBe(false)
    for (const item of list) expect(item[5]).toBeGreaterThan(0)
  }
})
