import { libraryRail } from '../src/libraryWalk'
import { fairchild } from '../src/quads'
import { placeBuilding } from '../src/foundations'
import { hameetman } from '../src/hameetman'
import { eastBarrier } from '../src/eastCourts'
import { openAvery, averyBarrier } from '../src/avery'
import { wellBarrier } from '../src/labCourt'
import { sharedBarrier, pageStairs } from '../src/sharedEntry'
import { stepIndex } from '../src/stairs'
import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { terrainSampler } from '../src/relief'
import data from '../public/data/campus.json'
import terrain from '../public/data/terrain.json'
import { profiles } from '../src/profiles'
import { bounds, occupied } from '../src/geo'
import { mallBarrier } from '../src/mall'
import { walkingRoutes } from '../src/walkers'
import { waterEdges } from '../src/water'

const ground = terrainSampler(
  {
    ...terrain,
    relief: new Int16Array(readFileSync('public/data/relief.bin').buffer),
  },
  data,
)
const buildings = data.buildings.map((b) => {
  const rect = bounds(b.p),
    [l, t, r, d] = rect,
    base = ground((l + r) / 2, (t + d) / 2)
  return { ...b, bounds: rect, base, top: base + b.h }
})
test('all building rings have valid terrain and numbered buildings have facade profiles', () => {
  for (const b of buildings) {
    if (b.code) expect(profiles[b.code], b.name).toBeDefined()
    for (const ring of [b.p, ...b.holes]) {
      expect(ring.length).toBeGreaterThanOrEqual(3)
      expect(
        ring.every(
          ([x, z]) => Number.isFinite(ground(x, z)) && ground(x, z) < b.top,
        ),
        b.name,
      ).toBe(true)
    }
  }
})
test('both Beckman Institute wings have walkable openings, with walls and ceilings', () => {
  const b = buildings.find((b) => b.code === '074')
  for (const [left, right] of [
    [-158, -143],
    [-119, -104],
  ]) {
    for (let x = left; x <= right; x += 0.25) {
      for (let bay = -2; bay <= 2; bay++) {
        const z = -166.1 + bay * 5.4
        for (const dz of [-0.82, 0, 0.82])
          expect(occupied([b], x, z + dz, ground(x,z)+2.1)).toBeUndefined()
      }
      expect(ground(x, -166.4) + 2.1).toBeLessThan(b.base + 3.45)
    }
    const mid = (left + right) / 2
    expect(occupied([b], mid, -180)).toBe(b)
    expect(occupied([b], mid, -166, b.base + 5.7)).toBe(b)
  }
})
test('pool axis and side paths climb to the arcade with clear bike lanes', () => {
  for (const x of [-40.2, -32.5, -24.8]) {
    expect(ground(x, 55) - ground(x, 49)).toBeCloseTo(0.6)
    for (let z = 45; z < 62; z += 0.25) {
      expect(mallBarrier(x, z, 0, 0.56)).toBe(false)
      expect(Math.abs(ground(x, z + 0.25) - ground(x, z))).toBeLessThan(0.15)
    }
  }
  expect(mallBarrier(-30.57, 55, 0, 0.23)).toBe(true)
  expect(mallBarrier(-32.5, 55, 4.9, 0.23)).toBe(true)
})
test('NPC paths reach all four quadrants', () => {
  const routes = walkingRoutes({ ...data, buildings }, ground, waterEdges(data))
  expect(
    new Set(routes.map(({ x, z }) => [Math.sign(x), Math.sign(z)].join())).size,
  ).toBeGreaterThanOrEqual(4)
})

test('five Beckman Lawn arches open into one gallery with solid piers', () => {
  const b=buildings.find(b=>b.code==='074')
  for(let i=-2;i<=2;i++){
    const z=-166.08+i*5.4
    for(let x=-157;x<-151.5;x+=.25)
      expect(occupied([b],x,z,b.base+1.8)).toBeUndefined()
    expect(occupied([b],-156,z,b.base+5.7)).toBe(b)
    if(i<2) {
      expect(occupied([b],-156,z+2.7)).toBe(b)
      expect(occupied([b],-154,z+2.7)).toBeUndefined()
    }
  }
})

test('Mudd and Arms connector has five traversable bays separated by piers', () => {
  const pitch = (162.05 - 142.32) / 5
  for (let i = 0; i < 5; i++) {
    const x = -162.05 + pitch * (i + .5)
    for (let z = 108; z < 116; z += .25) {
      expect(mallBarrier(x, z, 1.8, .23)).toBe(false)
      expect(occupied(buildings, x, z, ground(x,z) + 1.8)).toBeUndefined()
    }
    expect(mallBarrier(x - pitch / 2, 110.65, 0, .23)).toBe(true)
  }
})

test('Wilson gate and Page–Lloyd walkway leave open routes beside solid supports', () => {
  for (let d = -3; d <= 3; d += .25) {
    expect(wellBarrier(-218.3 + d, 113, 0, .23)).toBe(false)
    expect(wellBarrier(-218.3, 113 + d, 0, .23)).toBe(false)
  }
  expect(wellBarrier(-216, 115.3, 0, .23)).toBe(true)
  for (let z = 78; z < 88; z += .25)
    expect(sharedBarrier(209.8, z, 0, .23)).toBe(false)
  expect(sharedBarrier(208.4, 87.4, 0, .23)).toBe(true)
  const steps = stepIndex()
  pageStairs({ tread: steps.add, cyl() {}, box() {} }, ground)
  const base = ground(199.4, 85.85)
  for (let i = 0; i < 6; i++)
    expect(steps.height(199.2 - .4*i, 85.85, base)).toBeCloseTo(base + .15*(i+1))
  for(let z=85.85;z>84.7;z-=.1){
    expect(steps.height(195.5,z,base)).toBeCloseTo(base+.9)
    expect(sharedBarrier(195.5,z,0,.23)).toBe(false)
  }
  expect(sharedBarrier(204.55,77.35,0,.23)).toBe(false)
  expect(sharedBarrier(209.8,77.35,0,.23)).toBe(true)
  expect(sharedBarrier(204.25,86.9,0,.23)).toBe(true)
})

test('Avery arcade and left gate lead through the courtyard',()=>{
  const house={...buildings.find(o=>o.code==='099')}
  openAvery(house)
  for(const [x,end] of [[138.9,-277],[160.9,-294],[200.3,-277]]){
    for(let z=-271;z>end;z-=.2){
      expect(occupied([house],x,z)).toBeFalsy()
      expect(averyBarrier(x,z,0,.23)).toBe(false)
    }
  }
  // Turn west after the tables, then north through the left gate.
  for(let x=160.9;x>150.2;x-=.2)
    expect(averyBarrier(x,-293.5,0,.23)).toBe(false)
  for(let z=-293.5;z>-299;z-=.2){
    expect(occupied([house],150.2,z)).toBeFalsy()
    expect(averyBarrier(150.2,z,0,.23)).toBe(false)
  }
  expect(averyBarrier(155,-296,0,.23)).toBe(true)
  expect(averyBarrier(141.8,-273.5,0,.23)).toBe(true)
  expect(occupied([house],142,-290)).toBe(house)
})

test('Fairchild approaches and café return have continuous walking surfaces',()=>{
  const steps=stepIndex()
  const b={tread:steps.add,box(){},cyl(){},quad(){}}
  fairchild(b,{base:-1.93},ground)
  for(let i=0;i<4;i++)
    expect(steps.height(32.05+i*.5,39.27,-.93)).toBeCloseTo(-.78+i*.15)
  expect(steps.height(36,39.27,-.93)).toBeCloseTo(-.33)
  expect(ground(55.9,39.27)).toBeCloseTo(-.65)
  expect(ground(58,39.27)).toBeCloseTo(-4.75)
  for(let z=26.6;z<52;z+=.2){
    expect(steps.height(55.9,z,ground(55.9,z))).toBeCloseTo(-.65)
    expect(libraryRail(55.9,z,0,.52)).toBe(false)
  }
  expect(libraryRail(57.5,39,0,.22)).toBe(true)
  expect(libraryRail(64,28,0,.22)).toBe(true)
  expect(ground(69,51.8)).toBeGreaterThan(ground(65,39.27))
  const cafe={...buildings.find(o=>o.code==='051')}
  placeBuilding(cafe,ground)
  hameetman(b,cafe)
  for(let i=0;i<22;i++)
    expect(steps.height(126.37-i*.254,24.51,cafe.base)).toBeCloseTo(cafe.base+(i+1)*.192)
  expect(steps.height(119.4,24.51,cafe.base)).toBeCloseTo(cafe.base+4.224)
  expect(occupied([cafe],119.4,24.51)).toBeFalsy()
})

test('Venerable-facing terrace gate leaves an aisle through the hedge',()=>{
  for(let x=281;x<305;x+=.2) expect(eastBarrier(x,63.2,0,.52)).toBe(false)
  expect(eastBarrier(282,60,0,.22)).toBe(true)
  expect(eastBarrier(285,54.2,0,.22)).toBe(true)
})

test('Broad keeps café floor area and opens a straight lane past smaller storage',()=>{
  const area=p=>Math.abs(p.reduce((sum,[x,z],i)=>{
    const [a,c]=p[(i+1)%p.length]
    return sum+x*c-z*a
  },0))/2
  const site=buildings.map(o=>{
    if(o.code!=='096C') return o
    const copy={...o}
    placeBuilding(copy,ground)
    if(copy.storage) expect(area(copy.p)).toBeLessThan(area(o.p))
    else expect(area(copy.p)).toBeGreaterThanOrEqual(area(o.p))
    return copy
  })
  for(let x=-163;x<-128;x+=.25)
    for(const z of [-238.5,-237.4,-236.3]) expect(occupied(site,x,z)).toBeFalsy()
  expect(occupied(site,-138,-232)).toBeFalsy()
  expect(occupied(site,-132,-232)).toBeFalsy()
  for(const x of [-145,-147]) expect(occupied(site,x,-232)?.code).toBe('096C')
  const front=site.find(o=>o.code==='096C' && !o.storage).p.slice(4)
  const radius=9.52
  for(const [x,z] of front)
    expect(Math.hypot(x+137.32,z+230.5+radius)).toBeCloseTo(radius,5)
  // The chord of a sixth-circle arc equals the radius.
  expect(Math.hypot(front.at(-1)[0]-front[0][0],front.at(-1)[1]-front[0][1])).toBeCloseTo(radius,5)
})

test('Gates–Thomas leaves a clear walk beside the library fence',()=>{
  const lab={...buildings.find(o=>o.code==='044')}
  placeBuilding(lab,ground)
  for(let x=62;x<=75;x+=.25)
    expect(occupied([lab],x,54)).toBeUndefined()
  expect(occupied([lab],68,58)).toBe(lab)
})
