import { hallScreen } from "../src/world/kit/campus"
import { steeleLink, watsonFace, watsonObstacle } from "../src/world/watson/watson"
import { canopyBarrier } from "../src/world/chemistry/noyesNorth"
import { streetBarrier, streetFace, streetGardens } from '../src/world/wilson/wilsonLabs'
import { oliveEntries } from '../src/world/galcit/oliveLabs'
import { drivewayGrade } from '../src/world/avery/averyDrive'
import { broadSite, broadBarrier } from '../src/world/broad/broadCafe'
import { libraryRail } from '../src/world/fairchild/libraryWalk'
import { fairchild } from '../src/world/other/quads'
import { placeBuilding } from '../src/world/kit/foundations'
import { hameetman } from '../src/world/hameetman/hameetman'
import { eastBarrier } from '../src/world/athenaeum/eastCourts'
import { openAvery, averyBarrier } from '../src/world/avery/avery'
import { wellBarrier } from '../src/world/other/labCourt'
import { northPorch, stairZ } from '../src/world/houses/northPorch'
import { stepIndex } from '../src/gameplay/stairs'
import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { terrainSampler } from '../src/world/grounds/relief'
import data from '../public/data/campus.json'
import terrain from '../public/data/terrain.json'
import { profiles } from '../src/world/kit/profiles'
import { bounds, occupied } from '../src/gameplay/geo'
import { mallBarrier } from '../src/world/hall/mall'
import { walkingRoutes } from '../src/gameplay/walkers'
import { waterEdges } from '../src/gameplay/water'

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
  // A pier in each arcade wall, with the gallery open between them.
  expect(mallBarrier(-30.57, 54.1, 0, 0.23)).toBe(true)
  expect(mallBarrier(-30.57, 56.4, 0, 0.23)).toBe(true)
  expect(mallBarrier(-30.57, 55.3, 0, 0.23)).toBe(false)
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
  const steps = stepIndex()
  northPorch({ steps, tread: steps.add, cyl() {}, box() {} }, ground)
  const base = ground(199.4, stairZ)
  const blocked = (x,z)=>steps.solids.hits(x,z,.23,base,base+1.8)
  for (let z = 78; z < 88; z += .25)
    expect(blocked(209.8,z)).toBe(false)
  expect(blocked(210.825,85.508)).toBe(true)
  for (let i = 0; i < 6; i++)
    expect(steps.height(199.2 - .4*i, stairZ, base)).toBeCloseTo(base + .15*(i+1))
  for(let z=stairZ;z>83.52;z-=.1){
    expect(steps.height(195.5,z,base)).toBeCloseTo(base+.9)
    expect(blocked(195.5,z)).toBe(false)
  }
  expect(blocked(204.55,77.35)).toBe(false)
  expect(blocked(209.8,77.35)).toBe(true)
  expect(blocked(201.44,85.65)).toBe(true)
})

test('Avery arcade and west passage lead through the courtyard',()=>{
  const house={...buildings.find(o=>o.code==='099')}
  openAvery(house)
  for(const [x,end] of [[138.9,-277],[160.9,-294],[200.3,-277]]){
    for(let z=-271;z>end;z-=.2){
      expect(occupied([house],x,z)).toBeFalsy()
      expect(averyBarrier(x,z,0,.23)).toBe(false)
    }
  }
  // Turn west after the tables, then north past the fence.
  for(let x=160.9;x>150.2;x-=.2)
    expect(averyBarrier(x,-293.5,0,.23)).toBe(false)
  for(let z=-293.5;z>-299;z-=.2){
    expect(occupied([house],150.2,z)).toBeFalsy()
    expect(averyBarrier(150.2,z,0,.23)).toBe(false)
  }
  expect(averyBarrier(155,-296,0,.23)).toBe(false)
  for (const x of [159.4,164,168.49]) expect(averyBarrier(x,-300.05,0,.23)).toBe(true)
  expect(averyBarrier(164,-296,0,.23)).toBe(false)
  for(const z of [-273.52,-277.28]){
    expect(averyBarrier(141.8,z,0,.23)).toBe(true)
    expect(averyBarrier(143.94,z,0,.23)).toBe(false)
  }
  expect(averyBarrier(141.8,-275.4,0,.23)).toBe(false)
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
  // Surveyed lawn, about 2.4 m below the terrace. No deeper trench at the wall.
  for(let x=58;x<=72;x+=.5) for(let z=29;z<=49.5;z+=.5){
    expect(ground(x,z)).toBeGreaterThan(-3.2)
    expect(ground(x,z)).toBeLessThan(-.65)
    expect(Math.abs(ground(x+.5,z)-ground(x,z))).toBeLessThan(.22)
  }
  for(let x=58;x<=66;x+=.5) expect(Math.abs(ground(x,39.27)+3.1)).toBeLessThan(.08)
  // The east walk meets the bank without the former raised rim.
  expect(ground(72,39.27)-ground(66,39.27)).toBeLessThan(1.1)
  expect(ground(76,39.27)-ground(66,39.27)).toBeLessThan(1.8)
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

test('Broad has one curved café and an open plaza where storage stood',()=>{
  const site={buildings:buildings.map(o=>({...o}))}
  broadSite(site)
  expect(site.buildings.some(o=>o.code==="275")).toBe(false)
  const cafes=site.buildings.filter(o=>o.code==='096C')
  expect(cafes).toHaveLength(1)
  const [cafe]=cafes
  placeBuilding(cafe,ground)
  for(let x=-140;x<-130.3;x+=.25)
    for(let z=-245;z<-239;z+=.25)
      expect(occupied(site.buildings,x,z)).toBeFalsy()
  for(let x=-163;x<-128;x+=.25)
    expect(occupied(site.buildings,x,-238.9)).toBeFalsy()
  for(let z=-244;z<-234;z+=.2)
    expect(broadBarrier(-139,z,0,.52)).toBe(false)
  for(let z=-242;z<-234;z++) expect(broadBarrier(-130.32,z,0,.52)).toBe(false)
  expect(broadBarrier(-135.31,-240.8,0,.22)).toBe(true)
  // The solid rear room shares the curved storefront footprint.
  for(const [x,z] of [[-138,-224],[-135,-226],[-145,-224],[-140,-230],[-132,-232]])
    expect(occupied([cafe],x,z)).toBe(cafe)
  for(const [x,z] of [[-134,-224],[-132,-228],[-148,-234],[-141,-232],[-132,-235]])
    expect(occupied([cafe],x,z)).toBeFalsy()
})

test('Gates–Thomas leaves a clear walk beside the library fence',()=>{
  const lab={...buildings.find(o=>o.code==='044')}
  placeBuilding(lab,ground)
  for(let x=62;x<=75;x+=.25)
    expect(occupied([lab],x,54)).toBeUndefined()
  expect(occupied([lab],68,58)).toBe(lab)
})

test('Avery drive descends west then south to a closed gate',()=>{
  let last=Infinity
  for(const [x,z] of [[217,-348.6],[205,-348.6],[198.25,-348.6],[194.01,-346.84],[192.25,-342.6],[192.25,-336]]){
    const grade=drivewayGrade(x,z,4)
    expect(grade).toBeLessThan(last)
    expect(averyBarrier(x,z,0,.52)).toBe(false)
    last=grade
  }
  expect(averyBarrier(192.25,-335.2,0,.22)).toBe(true)
})

test('Kerckhoff pavilion opens east and Bechtel links follow their rooflines',()=>{
  const lab=buildings.find(b=>b.code==='027')
  for(let x=-215;x<-211.6;x+=.2)
    expect(occupied([lab],x,75.5,lab.base+1)).toBeFalsy()
  const hall=buildings.find(b=>b.code==='014')
  expect(occupied([hall],110,-313,hall.base+6)).toBe(hall)
  for(const z of [-313,-320]){
    expect(occupied([hall],110,z,hall.base+9)).toBe(hall)
    expect(occupied([hall],110,z,hall.base+11.5)).toBeFalsy()
  }
  expect(occupied([hall],27,-299,hall.base+7)).toBe(hall)
  expect(occupied([hall],27,-299,hall.base+9)).toBeFalsy()
  expect(occupied([hall],27,-327,hall.base+9)).toBe(hall)
  // The 2017 plans and Facilities imagery show a square connector
  // behind the stair and an open recess in front of it.
  expect(occupied([hall],73,-333.8,hall.base+9)).toBe(hall)
  expect(occupied([hall],73,-333.8,hall.base+11.5)).toBeFalsy()
  expect(occupied([hall],73,-336,hall.base+9)).toBeFalsy()
  expect(occupied([hall],75.1,-337,hall.base+9)).toBe(hall)
  expect(occupied([hall],73,-340,hall.base+9)).toBeFalsy()
})

test('paving under the southeast shade follows the slope across the plaza',()=>{
  for(let z=-17;z<=-11;z++)
    for(let x=-152;x<=-147;x++)
      expect(ground(x,z)).toBeCloseTo((ground(x-1,z)+ground(x+1,z))/2,2)
})

test('Chen forecourt stays flat and the Resnick core meets Noyes',()=>{
  for(let x=-183;x<=-137;x+=2)
    for(let z=-278;z<=-266;z+=2)
      expect(ground(x,z)).toBeCloseTo(ground(-160,-271),3)
  const core=buildings.find(b=>b.code==='019')
  for(let z=-113;z<-87;z++)
    expect(occupied([core],-160.8,z,core.base+1)).toBe(core)
})

test('Noyes approach follows one grade through the south path junction', () => {
  for (let x = -146; x <= -136; x += 2) {
    for (let z = -42; z < -19; z++)
      expect(ground(x,z) - ground(x,z+1)).toBeCloseTo(.048, 4)
  }
})

test('low service structures leave the covered bay accessible', () => {
  const yard = data.buildings.filter(o => ['069','270'].includes(o.code)).map(o => {
    const building = {...o}
    placeBuilding(building,ground)
    return building
  })
  expect(yard.every(o => o.h < 3.5)).toBe(true)
  expect(occupied(yard,129,-159)).toBeFalsy()
  expect(occupied(yard,129,-165)).toBeTruthy()
})

test('Firestone screen clears the drive and both lab stoops rise from Olive Walk',()=>{
  const steps=stepIndex()
  oliveEntries({steps,box(){},shape(){},tread:(...args)=>steps.add(...args)},ground)
  // Probe the walls actually registered with the walking surface and camera.
  const inFlightBridge=(x,z,y=ground(x,z))=>steps.solids.hits(x,z,0,y,y+1.6)
  const road=ground(107,111)
  expect(inFlightBridge(107,111)).toBe(false)
  expect(inFlightBridge(107,111,road+1)).toBe(false)
  // This north forecourt is open to the sky before the recessed span.
  expect(inFlightBridge(107,111,road+6)).toBe(false)
  for (const z of [113.3, 117.15, 121]) {
    expect(inFlightBridge(107,z)).toBe(false)
    expect(inFlightBridge(107,z,road+1)).toBe(false)
    expect(inFlightBridge(107,z,road+6)).toBe(true)
    expect(inFlightBridge(107,z,11.18)).toBe(true)
    expect(inFlightBridge(107,z,11.99)).toBe(z!==117.15)
    expect(inFlightBridge(107,z,12.04)).toBe(false)
  }
  expect(inFlightBridge(107,121.4,road+6)).toBe(false)
  expect(inFlightBridge(107,111,road+14)).toBe(false)
  for(const [x,z,s] of [[57.11,75.85,1],[115.49,109.26,-1]]){
    const y=ground(x,z)
    expect(steps.height(x,z+s,y)-y).toBeCloseTo(.765)
    expect(steps.height(x,z+s*2.6,y)-y).toBeCloseTo(.165)
    expect(steps.blocked(x,z+s,.5)).toBe(false)
  }
})

test('Wilson approach rises to the South Mudd landing without a drop at the top',()=>{
  const steps=stepIndex(), z=182.18
  streetGardens({steps,box(){},quad(){},shape(){},cyl(){},tread:(...a)=>steps.add(...a)},ground)
  // The B23 grade break is at x -230. Check all five risers and both
  // lanes. The former flight is now the level part of this same approach.
  for(const lane of [z-.95,z+.92]){
    const surface=x=>steps.height(x,lane,ground(x,lane))
    const foot=surface(-230.05)
    expect(surface(-227.85)-foot).toBeCloseTo(.75,2)
    const centers=[-229.81,-229.43,-229.05,-228.67,-228.24]
    for(let j=0;j<5;j++) expect(surface(centers[j])-foot).toBeCloseTo(.15*(j+1),2)
    expect(surface(-228.24)).toBeCloseTo(surface(-227.85),2)
    expect(steps.blocked(-229,lane,.52)).toBe(false)
    expect(surface(-223.85)).toBeCloseTo(surface(-221.8),2)
  }
  expect(steps.blocked(-229,z,.22)).toBe(true)
  expect(steps.blocked(-223,z,.52)).toBe(false)
})

test('Kármán matches the three-storey Guggenheim roof across the grade',()=>{
  const [a,b]=['045','046'].map(code=>{
    const o={...buildings.find(o=>o.code===code)}
    placeBuilding(o,ground)
    return o
  })
  expect(b.base+b.h).toBeCloseTo(a.base+a.h)
  expect(b.h).toBeCloseTo(3*3.85)
})

test('flight clears the low Noyes wing but stays below the adjacent roofs',()=>{
  const b=buildings.find(o=>o.code==='072')
  expect(occupied([b],-127,-105,b.base+4)).toBe(b)
  expect(occupied([b],-127,-105,b.base+5)).toBeUndefined()
  expect(occupied([b],-144,-105,b.base+5)).toBe(b)
  for(const z of [-98,-90,-84,-79]){
    expect(occupied([b],-127,z,b.base+5)).toBeUndefined()
    expect(occupied([b],-127,z,b.base+4)).toBe(b)
    expect(occupied([b],-144,z,b.base+5)).toBe(b)
  }
})

test('the Noyes portico clears the approach under the slab and above it',()=>{
  expect(canopyBarrier(-121.68,-80,1,.22)).toBe(false)
  expect(canopyBarrier(-123,-79.5,1,.22)).toBe(true)
  expect(canopyBarrier(-121.68,-80,4.25,.22)).toBe(true)
  expect(canopyBarrier(-121.68,-80,5,.22)).toBe(false)
})

test('Watson has two rows of corner lights and a clear lane under the link',()=>{
  const o={...buildings.find(o=>o.code==='095')}
  placeBuilding(o,ground)
  const panes=[]
  watsonFace(11,o.h,(u,v,w,h,d)=>{if(d>0)panes.push([u,v,w,h])},()=>{})
  expect(panes).toHaveLength(4)
  expect(new Set(panes.map(p=>p[1])).size).toBe(2)
  expect(Math.max(...panes.map(([,v,,h])=>v+h))).toBeLessThan(9)
  expect(watsonObstacle(100,-131,0,.52)).toBe(false)
  expect(watsonObstacle(100,-131,4,.22)).toBe(true)
})

test('Caltech Hall screen has three sets of five aligned under the arches',()=>{
  const centers=[]
  hallScreen({quad(){}},{pt:(...p)=>p,box:(u,v,d,w,h)=>{
    if(w===.8&&h===2.1)centers.push(u)
  }})
  const row=[...new Set(centers)]
  expect(centers).toHaveLength(8*15)
  expect(row).toHaveLength(15)
  expect(row.map((u,i)=>u-row[i-1]>1.6?i:0).filter(Boolean)).toEqual([5,10])
})

test('Steele north windows resume on both sides of the Watson walk and on the setback',()=>{
  const o=buildings.find(b=>b.code==='081')
  const left=steeleLink.x-steeleLink.width/2,right=left+steeleLink.width
  for(const i of [14,18]){
    const [x,z]=o.p[i],[X,Z]=o.p[i+1],L=Math.hypot(X-x,Z-z)
    const pos=u=>[x+(X-x)*u/L]
    const centers=[]
    streetFace({},o,i,L,()=>{},(u,v,w,h)=>{
      if(w===1.75 && h===12.8)centers.push(pos(u)[0])
    },pos,ground)
    expect(centers).toHaveLength(3)
    expect(centers.every(a=>a+1.06<left||a-1.06>right)).toBe(true)
    if(i===18){
      expect(Math.min(...centers)).toBeLessThan(left)
      expect(Math.max(...centers)).toBeGreaterThan(right)
    }
  }
})

test('Alles seating stays under the two pergolas with the central walk open',()=>{
  for(const z of [31,53]){
    for(const x of [-207.25,-203.75,-200.25,-196.75]){
      expect(streetBarrier(x,z,0,.22)).toBe(true)
      expect(streetBarrier(x,z,2,.22)).toBe(false)
    }
  }
  for(let x=-211;x<=-184;x++)
    for(const z of [37,42,47])expect(streetBarrier(x,z,0,.52)).toBe(false)
})

test('Broad Receiving leaves the former garage frontage open to the service drive',()=>{
  const site={buildings:buildings.map(o=>({...o}))}
  broadSite(site)
  const receiving=site.buildings.find(o=>o.code==='096R')
  placeBuilding(receiving,ground)
  for(let z=-220;z<-213;z+=.5){
    expect(occupied(site.buildings,-138,z)).toBe(receiving)
    expect(occupied(site.buildings,-136,z)).toBeFalsy()
    expect(broadBarrier(-136,z,0,.52)).toBe(false)
  }
})

test('Resnick south approach stays flush with the doors across the fork', () => {
  for (let x=-226; x<=-211; x++)
    for (let z=-84; z<=-75; z++)
      expect(ground(x,z)).toBeCloseTo(3.65, 2)
})

test('Del Mar sidewalks follow the same gentle cross slope as the road', () => {
  for (let x=98; x<=215; x+=3) {
    const z = -380-(x-121)*.36
    for (let dz=-13; dz<=13; dz++)
      expect(ground(x,z+dz)-ground(x,z)).toBeCloseTo(-.012*dz, 3)
  }
})
