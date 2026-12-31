import { expect, test } from 'vitest'
import { arrivalBlock, flightBlock, ground, benchSpots } from '../rooms/playfield'

test('both arms of the P3 descent use the stair cut and the open canopy', () => {
  let drops = 0
  let prior = -2.81
  const sample = (x,z) => {
    const y = ground(x,z)
    expect(arrivalBlock(x,z)).toBe(false)
    expect(y-prior).toBeGreaterThan(-.2)
    expect(y-prior).toBeLessThan(.026)
    if (y<prior-.1) drops++
    prior = y
  }
  for (let x=-52.5; x>=-57.25; x-=.0625) sample(x,283.8)
  expect(prior).toBeCloseTo(-4.11,1)
  for (let z=283.8; z<285.51; z+=.0625) sample(-57.25,z)
  for (let x=-57.25; x<=-53.5; x+=.0625) sample(x,285.5)
  expect(prior).toBeCloseTo(-5.41,1)
  expect(drops).toBe(16)
  for (const [x,z] of [[-54,283],[-55,284.625],[-56.2,286.25],[-55,279],[-52.97,281.54]]) {
    expect(arrivalBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z,true)).toBe(true)
  }
  for (const x of [-58.77,-55.66,-52.58]) {
    const y = 1.37 - Math.abs(x+55.64)*.336
    expect(flightBlock({x,z:282.62,y})).toBe(true)
    expect(flightBlock({x,z:282.62,y:y+1.97})).toBe(false)
  }
  expect(flightBlock({x:-55.67,z:282.42,y:-1.15})).toBe(false)
})

test('the two seating bays leave a continuous path along the court fence', () => {
  for (const [x,z] of [[-35.43,260.76],[-35.58,335.48]]) {
    const row = benchSpots.filter(([u,v])=>Math.abs(u-x)<.02 && Math.abs(v-z)<2)
    expect(row).toHaveLength(3)
    for (const [u,v,y] of row) {
      expect(y - ground(u,v)).toBeGreaterThan(.19)
      expect(y - ground(u,v)).toBeLessThan(.71)
      expect(arrivalBlock(u,v)).toBe(true)
      expect(flightBlock({x:u,y:y+.19,z:v})).toBe(true)
    }
    for (let dz=-4;dz<=4;dz+=.1) for (const bike of [false,true])
      expect(arrivalBlock(-34.64,z+dz,bike)).toBe(false)
  }
})

test('the welcome pylon and west stem block arrivals in the same places as the walk', () => {
  for (const [x,z] of [[-36.75,216.18],[-37.4,225.7]]) {
    expect(arrivalBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z,true)).toBe(true)
    expect(arrivalBlock(-34.59,z)).toBe(false)
  }
  expect(flightBlock({x:-36.75,y:ground(-36.75,216.18)+1.5,z:216.18})).toBe(true)
})

test('sky, canopy and exercise gear leave both west doors into the Barn open', () => {
  for (const z of [463.12,468]) for (let x=-24.5;x<=-21;x+=.1) {
    expect(ground(x,z)).toBeCloseTo(-4.66,1)
    expect(arrivalBlock(x,z)).toBe(false)
    expect(flightBlock({x,z,y:-3.1})).toBe(false)
  }
  for (const [x,z,y] of [[-15,466,-.88],[-4.2,465.92,-3],[-22.28,465,-3.1],[-29,465,-1.68]])
    expect(flightBlock({x,y,z})).toBe(true)
  expect(flightBlock({x:-29,z:465,y:-3.1})).toBe(false)
  expect(arrivalBlock(-18.61,466.23)).toBe(true)
  expect(arrivalBlock(-13.2,460.98)).toBe(true)
})
