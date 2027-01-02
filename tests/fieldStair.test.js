import { expect, test } from 'vitest'
import { grid, walk } from './terrainFixture'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { fieldBarrier } from '../src/world/athletics/fields'
import { stairLevel } from '../src/world/athletics/fieldStairPlan'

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

test('the mapped sidewalk keeps its full width beside both flights',()=>{
  // Western edge of Facilities path 1484. No recess in the through path.
  for(let z=282.8;z<=286.45;z+=.02) {
    for (const x of [-53.88,-53.625,-53.5,-53.25,-53,-52.75,-52.5]) {
      expect(grid.elevation(x,z),[x,z].join()).toBeCloseTo(-2.81,3)
      expect(walk(x,z)).toBeCloseTo(-2.81,3)
      if (x>=-53.625) expect(blocked(x,z,true),[x,z].join()).toBeFalsy()
    }
  }
})

test('the exposed top landing is flush up to the first tread',()=>{
  for (let x=-53.8;x> -55.375+.00001;x-=.003)
    expect(walk(x,283.66)).toBeCloseTo(-2.81,2)
})

test('cut lines stay hidden behind the concrete walls, with no daylight along the full length',()=>{
  for(let x=-59.215;x< -52.72;x+=.042) {
    for(const z of [282.955,286.295,...(x> -55.365?[284.58]:[])])
      expect(grid.elevation(x,z),[x,z].join()).toBeCloseTo(-2.81,2)
  }
  for(let z=283;z<286.25;z+=.041)
    for (const x of [-59.295,-54.08,-52.705]) expect(grid.elevation(x,z)).toBeCloseTo(-2.81,2)
})

test('the crossing reaches a flight down to the return and a second flight below it',()=>{
  const path=[]
  for (let x=-50;x>=-58.625;x-=.025) path.push([x,283.8])
  for (let z=283.8;z<285.5;z+=.025) path.push([-58.625,z])
  for (let x=-58.625;x<=-54.935;x+=.025) path.push([x,285.5])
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
  expect(walk(-58.615,284.75)).toBeCloseTo(-4.11,1)
  expect(previous).toBeCloseTo(-5.41,1)
})

test('each riser sits on an eighth-metre room grid boundary',()=>{
  for (const z of [283.8,285.5]) for(let i=0;i<30;i++){
    const start=-58.5+i/8
    const center=walk(start+.0625,z)
    for(const dx of [.001,.031,.09,.124])
      expect(walk(start+dx,z),[start+dx,z].join()).toBeCloseTo(center,4)
  }
})

test('the survey adapter sees the high side of both nosings, including the landing',()=>{
  for(const z of [283.8,285.5]) for(let i=0;i<=7;i++) {
    const x=-58+i*.375
    for(const delta of [-.0625,-.001,-1e-10,0,1e-10,.001,.0625]) {
      expect(stairLevel(x+delta,z),[x,delta,z].join()).toBeCloseTo(walk(x+delta,z),5)
    }
  }
  expect(stairLevel(-58.6,282.8)).toBeUndefined()
  expect(stairLevel(-53.93,285)).toBeUndefined()
})

test('the apron has no drop beside a tread, handrail or side landing',()=>{
  for (const [x,z] of [[-54.8,282.5],[-53.06,283.77],[-55.58,286.65],[-59.55,285.5]]) {
    expect(walk(x,z)).toBeCloseTo(-2.81,1)
    expect(grid.elevation(x,z)).toBeCloseTo(-2.81,1)
  }
  for (const [x,z] of [[-59.255,284.32],[-55.375,283],[-55,286.25],[-54.125,285.5],[-54.25,284.625],
    [-55.82,279.4],[-58.36,287.28],[-52.97,281.54]]) {
    expect(blocked(x,z),[x,z]+' on foot').toBe(true)
    expect(blocked(x,z,true),[x,z]+' riding').toBe(true)
  }
  for (let z=271;z<292;z+=.125) expect(blocked(-49.55,z,true)).toBeFalsy()
  for (let x=-52.375;x>=-56.625;x-=.06) expect(blocked(x,283.8,true)).toBeFalsy()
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
