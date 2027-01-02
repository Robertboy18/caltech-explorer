import { expect, test } from 'vitest'
import { grid, survey } from './terrainFixture'
import { passableStep, ride } from '../src/gameplay/motion'
import { walkingSurface, stepIndex } from '../src/gameplay/stairs'
import { ground as shared } from '../rooms/playfield'

const ground = walkingSurface(survey,grid.elevation,stepIndex())
const ramp = z => Math.min(4.15,3.633 + .03735 * (-z - 278.5))

test('the narrow Avery ramp climbs straight north between two level dining courts', () => {
  // B23 ground medians, excluding walls, steps and the planter.
  for (let i = 0; i <= 140; i++) {
    const z = -278.5 - i / 10
    for (const x of [147.95,150,153.52]) expect(ground(x,z)).toBeCloseTo(4.15,1)
    for (const x of [158.5,161,165]) expect(ground(x,z)).toBeCloseTo(3.62,1)
    for (const x of [155.16,155.9,156.46]) {
      const h = ground(x,z)
      expect(Math.abs(h-ramp(z)), [x,z].join()).toBeLessThan(.029)
      expect(Math.abs(h-ground(x,z+.1))).toBeLessThan(.007)
    }
  }
})

test('side steps die into the ramp and the opposite flight emerges toward the north', () => {
  const high = [-279,-289,-292.4]
  function risers(l, r, z) {
    const drops = []
    for (let i=0;i<Math.round((r-l)*100);i++) {
      const x=l+i/100
      const before=ground(x,z), after=ground(x+.01,z)
      if (before-after>.035) drops.push(x)
      expect(before-after).toBeLessThan(.18)
      expect(before-after).toBeGreaterThan(-.003)
    }
    return drops
  }
  const west = high.map(z=>risers(153.62,155.2,z))
  const east = high.map(z=>risers(156.48,158.2,z))
  expect(west[0].length).toBeGreaterThanOrEqual(3)
  expect(west[2]).toHaveLength(0)
  expect(east[0]).toHaveLength(0)
  expect(east[2].length).toBeGreaterThanOrEqual(3)
  for (const x of [160.88,162.92,166.11]) {
    expect(ground(x,-294.12)).toBeCloseTo(4.16,1)
    expect(ground(x,-292.25)).toBeCloseTo(3.62,1)
  }
})

test('the wheelbase clears both side flights and the short stair at the north end', () => {
  for (const z of [-279.2,-285.3,-291.8]) {
    for (const sign of [-1,1]) {
      const p = {x:156-3*sign, z, yaw:sign*Math.PI/2}
      expect(ride(p,0,6,ground,()=>false)).toBe(true)
      expect(p.x).toBeCloseTo(156+3*sign,2)
    }
  }
  for (const x of [155.85,156.46,161,166]) {
    for (let i=0;i<207;i++) {
      const z = -296 + i/10
      const bottom=ground(x,z), next=ground(x,z+.1)
      expect(passableStep(bottom,next) && passableStep(next,bottom)).toBe(true)
    }
    const p = {x,z:-276.45,yaw:0}
    expect(ride(p,0,19.85,ground,()=>false)).toBe(true)
    expect(p.z).toBeCloseTo(-296.3)
    expect(ride(p,0,-19.85,ground,()=>false)).toBe(true)
    expect(p.z).toBeCloseTo(-276.45)
  }
})

test('the room and local path agree on both terrace levels, ramp and gallery', () => {
  for (const x of [149,155.55,156.4,161,164.1]) for(const z of [-279.1,-285.7,-288.5,-291.2,-295]) {
    expect(Math.abs(shared(x,z)-ground(x,z)), [x,z].join()).toBeLessThan(.061)
  }
})
