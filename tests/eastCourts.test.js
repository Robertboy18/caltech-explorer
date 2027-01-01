import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { bounds, occupied } from '../src/gameplay/geo'
import { eastBarrier, eastGrade } from '../src/world/athenaeum/eastCourts'
import { parkingBarrier } from '../src/world/grounds/parking'

test('both California Boulevard gates descend to a clear parking aisle', () => {
  for (const x of [208, 226.25]) {
    let last = -4
    for (let z = 189; z >= 173; z -= .25) {
      expect(eastBarrier(x,z,0,.55)).toBe(false)
      expect(parkingBarrier(x,z,0,.55)).toBe(false)
      const grade = eastGrade(x,z,-4.25)
      expect(grade).toBeLessThanOrEqual(last)
      last = grade
    }
    expect(last).toBeCloseTo(-5.9)
  }
  expect(eastBarrier(217,177,0,.23)).toBe(true)
})

test('Venerable pedestrian path stays open through both bends', () => {
  for(let z=4; z<=29; z+=.2)
    expect(eastBarrier(Math.max(277.5,291-z),z,0,.55)).toBe(false)
})

test('the west arcade roof and column barriers leave the old lawn footprint clear', () => {
  for (const pad of [.22, .36]) {
    for (const x of [303.35, 306.65])
      for (const h of [0, 1.65, 4.8]) expect(eastBarrier(x,95.5,h,pad)).toBe(false)
    for (const x of [309.25, 312.55]) {
      expect(eastBarrier(x,94.386,0,pad)).toBe(true)
      expect(eastBarrier(x,95.5,0,pad)).toBe(false)
      expect(eastBarrier(x,95.5,4.8,pad)).toBe(true)
      expect(eastBarrier(x,94.386,16,pad)).toBe(false)
    }
    expect(eastBarrier(325.35,93.94,0,pad)).toBe(true)
    expect(eastBarrier(325.35,95.5,0,pad)).toBe(false)
  }
})

test('Athenaeum court connects the garden steps to the recessed doors', () => {
  const ath = data.buildings.find(o=>o.code==='061')
  const buildings = [{...ath,bounds:bounds(ath.p),base:-2.77,top:9}]
  // Walk straight down the newly open axis and through both adjacent arches.
  for(const entry of [93.27, 95.5, 97.73]) for(let x=301; x<332; x+=.2){
    const z=x<320 ? entry : 95.5
    expect(occupied(buildings,x,z,1)).toBeUndefined()
    expect(eastBarrier(x,z,0,.23)).toBe(false)
  }
  expect(occupied(buildings,334,95.5,1)).toBeDefined()
  for (const x of [309.25, 312.55]) expect(eastBarrier(x,94.2,0,.23)).toBe(true)
})

test('California and Hill walls follow the sidewalks and leave the approaches open', () => {
  for(const x of [244,279,290,330,355])
    expect(eastBarrier(x,187.75,0,.22)).toBe(true)
  for(const x of [282.28,320.88])
    expect(eastBarrier(x,187.75,0,.55)).toBe(false)
  for(const z of [39,50,62,100,125,150,180])
    expect(eastBarrier(z<140?359:359.65,z,0,.22)).toBe(true)
  for(const z of [44,55,67.4,117.6,135.76])
    expect(eastBarrier(z<140?359:359.65,z,0,.55)).toBe(false)
})
