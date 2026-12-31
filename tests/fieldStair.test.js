import { expect, test } from 'vitest'
import { grid, walk } from './terrainFixture'
import { obstruction, flightBlocked } from '../src/navigation'
import { fieldBarrier } from '../src/fields'

const clear = () => false
const blocked = (x,z,ride=false) => obstruction(clear,clear,walk,x,z,undefined,ride)
const inAir = (x,z,y) => flightBlocked(clear,clear,walk,x,z,y)

test('the east fence follows the recess behind the canopy and rejoins the open gate',()=>{
  for (const z of [276.82,278,281.35,284.5,287.21])
    expect(fieldBarrier(-60.72,z)).toBe(true)
  for (const x of [-60.54,-59.98,-59.57,-59.24]) expect(fieldBarrier(x,287.28)).toBe(true)
  expect(fieldBarrier(-59,284.5,3)).toBe(false)
  expect(fieldBarrier(-59,306)).toBe(false)
})

test('the exposed top landing is flush up to the first tread',()=>{
  for (let x=-53.8;x> -54+.00001;x-=.003)
    expect(walk(x,283.66)).toBeCloseTo(-2.81,2)
})

test('cut lines stay hidden behind the concrete walls, with no daylight along the full length',()=>{
  for(let x=-57.84;x< -52.72;x+=.042) {
    for(const z of [282.955,286.295,...(x> -53.99?[284.58]:[])])
      expect(grid.elevation(x,z),[x,z].join()).toBeCloseTo(-2.81,2)
  }
  for(let z=283;z<286.25;z+=.041)
    for (const x of [-57.92,-52.705]) expect(grid.elevation(x,z)).toBeCloseTo(-2.81,2)
})

test('the crossing reaches a flight down to the return and a second flight below it',()=>{
  const path=[]
  for (let x=-50;x>=-57.25;x-=.025) path.push([x,283.8])
  for (let z=283.8;z<285.5;z+=.025) path.push([-57.25,z])
  for (let x=-57.25;x<=-53.56;x+=.025) path.push([x,285.5])
  let previous=walk(...path[0]), drops=0
  for (const [x,z] of path) {
    const y=walk(x,z)
    expect(y).toBeGreaterThanOrEqual(grid.elevation(x,z)-.001)
    expect(y-previous).toBeGreaterThan(-.20)
    expect(y-previous).toBeLessThan(.022)
    if (previous-y>.09) drops++
    expect(blocked(x,z),x+','+z).toBeFalsy()
    previous=y
  }
  expect(drops).toBe(16)
  expect(walk(-57.24,284.75)).toBeCloseTo(-4.11,1)
  expect(previous).toBeCloseTo(-5.41,1)
})

test('the apron has no drop beside a tread, handrail or side landing',()=>{
  for (const [x,z] of [[-54.8,282.5],[-53.06,283.77],[-55.58,286.65],[-58.52,285.5]]) {
    expect(walk(x,z)).toBeCloseTo(-2.81,1)
    expect(grid.elevation(x,z)).toBeCloseTo(-2.81,1)
  }
  for (const [x,z] of [[-57.88,284.32],[-54,283],[-55,286.25],[-52.75,285.5],[-54.25,284.625],
    [-55.82,279.4],[-58.36,287.28],[-52.97,281.54]]) {
    expect(blocked(x,z),[x,z]+' on foot').toBe(true)
    expect(blocked(x,z,true),[x,z]+' riding').toBe(true)
  }
  for (let z=271;z<292;z+=.125) expect(blocked(-49.55,z,true)).toBeFalsy()
  for (let x=-52.375;x>=-55.25;x-=.06) expect(blocked(x,283.8,true)).toBeFalsy()
})

test('a flyer can pass below the open span and over both roof volumes',()=>{
  expect(inAir(-55.7,278.2,-1.12)).toBe(true)
  expect(inAir(-55.7,278.2,3.64)).toBeFalsy()
  for (const [x,y] of [[-58.77,.17],[-55.66,1.35],[-52.58,.35]]) {
    expect(inAir(x,282.62,y)).toBe(true)
    expect(inAir(x,282.62,y+1.97)).toBeFalsy()
  }
  expect(inAir(-55.67,282.42,-1.15)).toBeFalsy()
  expect(inAir(-56.17,284,-2.12)).toBeFalsy()
  expect(inAir(-57.2,285.78,-2.62)).toBeFalsy()
  expect(inAir(-55.64,282.82,.604)).toBe(true)
  expect(inAir(-55.64,286.02,.604)).toBe(true)
})
