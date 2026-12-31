import { expect, test } from 'vitest'
import { arrivalBlock, arrivalLevel, flightBlock, ground, benchSpots, staticBlock } from '../rooms/playfield'
import { walk } from './terrainFixture'

test('the pool rail, piers and both closed gates block the shared site at the surveyed line',()=>{
  for(let x=-173.75;x<=-114.8;x+=.125) {
    expect(staticBlock(x,415.04),String(x)).toBe(true)
    expect(arrivalBlock(x,415.04,true),String(x)).toBe(true)
    expect(flightBlock({x,z:415.04,y:-2.38}),String(x)).toBe(true)
  }
  for(let x=-167;x< -110;x+=.125) {
    expect(arrivalBlock(x,412.49,true),String(x)).toBe(false)
    expect(flightBlock({x,z:412.49,y:-2.2}),String(x)).toBe(false)
  }
  for(const x of [-117.04,-170.7]){
    expect(arrivalBlock(x,414)).toBe(false)
    expect(arrivalBlock(x,414,true)).toBe(false)
  }
})

test('shared flight respects the pool banners above the clear planting edge',()=>{
  for(const x of [-113.42,-121.93,-135.21,-148.42,-161.58]) {
    const y=ground(x,414.22)
    expect(staticBlock(x,414.22),String(x)).toBe(true)
    expect(flightBlock({x,z:414.22,y:y+1.36}),String(x)).toBe(true)
    expect(flightBlock({x,z:413.72,y:y+2.76}),String(x)).toBe(true)
    expect(flightBlock({x,z:413.72,y:y+1.45}),String(x)).toBe(false)
    expect(flightBlock({x,z:414.22,y:y+4.67}),String(x)).toBe(false)
  }
  expect(arrivalBlock(-146.41,414.34)).toBe(true)
  expect(arrivalBlock(-146.41,414.6)).toBe(true)
  expect(arrivalBlock(-131.3,414.1)).toBe(true)
  expect(arrivalBlock(-131.3,414.26)).toBe(true)
})

test('a shared arrival exactly on a P3 riser stands on its higher tread',()=>{
  for(const z of [283.8,285.5]) for(let i=0;i<=7;i++) {
    const x=-58+i*.375
    for(const dx of [-.0625,-.001,0,.001,.0625]) {
      const y=walk(x+dx,z)
      expect(arrivalLevel(x+dx,z),[x,dx,z].join()).toBeCloseTo(y,4)
      expect(ground(x+dx,z)).toBeCloseTo(y,4)
    }
  }
})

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
  for (let x=-52.5; x>=-58.625; x-=.0625) sample(x,283.8)
  expect(prior).toBeCloseTo(-4.11,1)
  for (let z=283.8; z<285.51; z+=.0625) sample(-58.625,z)
  for (let x=-58.625; x<=-54.875; x+=.0625) sample(x,285.5)
  expect(prior).toBeCloseTo(-5.41,1)
  expect(drops).toBe(16)
  for (const [x,z] of [[-55.375,283],[-55,284.625],[-56.2,286.25],[-55,279],[-52.97,281.54]]) {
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

test('shared P3 heights, lane edges, bar and parking marker match the driveway',()=>{
  for(const z of [400.25,401.5,403.5,405.25,406.5]) {
    for(let x=-96;x<-51;x+=.125) {
      const slab=x< -95 ? -8.215+(x+95)*.06 : x<=-60 ? -6.70+(x+80)*.101 :
        x<=-54 ? -4.68+(x+60)*.074 : -4.236+(x+54)*.034
      // The level map samples eighth-metre cell centers. At the crossing
      // the low concrete refuge is the top surface within the red curb.
      const u=x+.0625, v=z+.0625
      const curb=(u-Math.max(-53,Math.min(-51.47,u)))**2+(v-403.37)**2<=1.02**2
      const y=curb ? -4.16+.029*(u+54) : slab
      expect(Math.abs(ground(x,z)-y),[x,z].join()).toBeLessThan(.04)
      expect(arrivalBlock(x,z)).toBe(false)
      expect(arrivalBlock(x,z,true)).toBe(false)
    }
    expect(flightBlock({x:-59.8,z,y:-1.58})).toBe(true)
    expect(flightBlock({x:-59.8,z,y:-2.22})).toBe(true)
    expect(flightBlock({x:-59.8,z,y:-2.94})).toBe(false)
    expect(flightBlock({x:-77,z,y:-3.1})).toBe(false)
    expect(arrivalBlock(-98.92,z)).toBe(true)
  }
  for(const x of [-94,-80,-64,-60,-56])
    for(const z of [399.19,407.68]) expect(arrivalBlock(x,z,true)).toBe(true)
  expect(arrivalBlock(-51.85,393.55)).toBe(true)
  for (let z=283;z<286.25;z+=.125) {
    expect(arrivalBlock(-53.47,z,true)).toBe(false)
    expect(Math.abs(ground(-53.47,z)+2.81)).toBeLessThan(.025)
  }
})

test('the fourth Brown palm still blocks the close side of its eastern tile', () => {
  expect(staticBlock(-39.95,417.25)).toBe(true)
  expect(staticBlock(-39.42,417.25)).toBe(false)
})

test('the four leaning palms at Brown keep the connecting walk open',()=>{
  for(const [x,z] of [[-60.22,415.32],[-55.55,415.33],[-42.09,415.32],[-40.54,417.45]]) {
    expect(arrivalBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z,true)).toBe(true)
    expect(staticBlock(x,z)).toBe(true)
  }
  for(let x=-65;x<=-40;x+=.125) {
    expect(arrivalBlock(x,412.83)).toBe(false)
    expect(arrivalBlock(x,412.83,true)).toBe(false)
  }
  for(const [x,z] of [[-49,416.7],[-46.4,416.8],[-52.6,416.42],[-58.9,416.93]]) {
    expect(arrivalBlock(x,z)).toBe(true)
    expect(flightBlock({x,z,y:-2.55})).toBe(true)
    expect(flightBlock({x,z,y:-.24})).toBe(false)
  }
})

test('Brown’s check-in pier stops at the roof and leaves the door approach open',()=>{
  for(const x of [-76.24,-74,-73.12]) {
    expect(flightBlock({x,z:415.10,y:.0272})).toBe(true)
    expect(flightBlock({x,z:415.10,y:.5272})).toBe(false)
  }
  // A walker can approach closer than the room can place a new arrival.
  // At z=415.42 the cell's south edge touches the slider's setback.
  for(const x of [-80.28,-78.82]) {
    expect(staticBlock(x,415.42)).toBe(false)
    expect(arrivalBlock(x,415.42)).toBe(true)
    expect(arrivalBlock(x,414.75)).toBe(false)
  }
  for(let x=-80.14;x<=-77.23;x+=.0625)
    for(let z=414.25;z<=415.25;z+=.0625)
      expect(arrivalBlock(x,z),[x,z].join()).toBe(false)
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
