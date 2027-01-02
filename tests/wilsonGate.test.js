import { expect, test } from 'vitest'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { ride, passableStep } from '../src/gameplay/motion'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { muddGate, pavilion, wells, wellBarrier } from '../src/world/other/labCourt'
import { streetGardens } from '../src/world/wilson/wilsonLabs'
import { grid, survey } from './terrainFixture'
import data from '../public/data/campus.json'

const ground=grid.elevation
const wet=waterEdges(data)
const labs=['023','027'].map(code=>{
  const o=structuredClone(data.buildings.find(b=>b.code===code))
  placeBuilding(o,ground)
  return o
})
const at=buildingIndex(labs)
const x=-218.3
const z=107.73
function record(){
  const steps=stepIndex(), blocks=[], points=[]
  const b={
    steps,box(...a){blocks.push(a)}, shape(){}, cyl(){},
    quad(a,b,c,d){points.push(a,b,c,d)},
    tread(...a){steps.add(...a)},
  }
  muddGate(b,ground)
  pavilion(b,labs[1].base)
  wells(b,ground)
  streetGardens(b,ground)
  return {blocks,points,steps,surface:walkingSurface(survey,ground,steps)}
}

test('Wilson gate dome and flank posts straddle the actual 83–717 arrival line',()=>{
  const {points,blocks}=record()
  expect(data.paths[83][0].at(-1)).toEqual(data.paths[717][0][0])
  expect(data.paths[83][0].at(-1)[1]).toBe(z)
  for(const center of [z,75.32]){
    const peak=points.filter(([u,,v])=>Math.abs(x-u)<.4&&Math.abs(v-center)<.4)
    expect(peak.length).toBeGreaterThan(0)
    const y=Math.max(...peak.map(p=>p[1]))
    expect(y).toBeGreaterThan(8.38)
    expect(y).toBeLessThan(8.75)
    for(const s of [-1,1])for(const t of [-1,1]){
      const u=x+s*2.28,v=center+t*2.28
      expect(blocks.some(([a,,b,w,h])=>Math.hypot(u-a,v-b)<.04&&w>1&&h>4)).toBe(true)
      expect(wellBarrier(u,v,0,.23)).toBe(true)
    }
  }
  // North Mudd has a separate arched gallery with a real pier south of the dome.
  expect(blocks.some(([u,,v,w,h,d])=>Math.abs(u+216)<.2+w/2 && Math.abs(v-115.3)<d/2 && h>2)).toBe(true)
  expect(wellBarrier(-216,115.3,0,.23)).toBe(true)
  for (const v of [75.32,91.1,107.73,113,117.9]) expect(wellBarrier(-216,v,0,.23)).toBe(false)
})

test('the foot and bike paths cross the treads and the open aisle both ways',()=>{
  const {surface,steps}=record()
  const blocked=(u,v,wheel)=>obstruction(at,wet,surface,u,v,undefined,!wheel,wheel)
  for(const [a,b,span,dx,dz] of [
    [-224,z,15,1,0],[-224,75.32,14,1,0],[-224,91.1,16,1,0],
    [x,103.25,12,0,1], [x,72.1,8,0,1], [-221,117.9,6.1,1,0],
  ]){
    const shifts=b===91.1?[-.14,0,.14]:[-.46,0,.46]
    for(const shift of shifts){
      const startX=a-dz*shift, startZ=b+dx*shift
      let h=surface(startX,startZ)
      for(let i=0;i<=span*12;i++){
        const u=startX+dx*i/12,v=startZ+dz*i/12, next=surface(u,v)
        expect(passableStep(h,next)&&passableStep(next,h),JSON.stringify({u,v,h,next})).toBe(true)
        expect(!!obstruction(at,wet,surface,u,v,undefined,false),JSON.stringify({u,v})).toBe(false)
        expect(steps.blocked(u,v,.23)).toBe(false)
        h=next
      }
      const p={x:startX,z:startZ,yaw:dx?Math.PI/2:Math.PI}
      const step=()=>JSON.stringify({startX,startZ,p})
      expect(ride(p,0,span,surface,blocked),step()).toBe(true)
      expect(p.x,step()).toBeCloseTo(startX+span*dx)
      expect(p.z,step()).toBeCloseTo(startZ+span*dz)
      expect(ride(p,0,-span,surface,blocked),step()).toBe(true)
      expect(p.x).toBeCloseTo(startX)
      expect(p.z).toBeCloseTo(startZ)
    }
  }
})

test('stored flights clear the stone at the full probe radius and stay under open arches',()=>{
  const {surface}=record()
  for(const [u,c,y] of [[-216,74,8.18], [x,75.32,8.3], [x,z,8.3],
    [-216.12,113.16,5.35], [-216.12,117.88,6.53], [x,z,2.9], [x,75.32,2.9]]) {
    const base=surface(u,c)
    const alt=y-base
    const pose={x:u,z:c,alt}
    expect(!!flightBlocked(at,wet,surface,u,c,y)).toBe(y>3)
    const raised=settledAltitude(at,surface,pose)
    if(y>3)expect(raised).toBeGreaterThan(alt)
    else expect(raised).toBe(alt)
    expect(flightBlocked(at,wet,surface,u,c,base+raised)).toBeFalsy()
    expect(settledAltitude(at,surface,{...pose,alt:raised})).toBeCloseTo(raised,6)
  }
})

test('terracotta landings clear the road grade and camera remains below or above the dome',()=>{
  const {surface}=record()
  for(const c of [z,75.32]){
    expect(surface(x,c)).toBeGreaterThan(.89)
    expect(surface(x,c)).toBeLessThan(1.11)
    expect(surface(x-3.7,c)).toBeLessThan(surface(x,c)-.22)
    for (const [eye,blocked] of [[2.9,false],[6.4,true],[8.3,true],[10.51,false]])
      expect(!!flightBlocked(at,wet,surface,x,c,eye),String([c,eye])).toBe(blocked)
  }
  expect(!!flightBlocked(at,wet,surface,x,113,6.2)).toBe(false)
})

test('the south return and both ends of the covered walk keep a wheel-clear landing',()=>{
  const {surface}=record()
  const blocked=(u,v,wheel)=>obstruction(at,wet,surface,u,v,undefined,!wheel,wheel)
  for(let i=-9;i<=9;i++){
    const p={x:-214.1+i*.1,z:129.82,yaw:0}
    expect(ride(p,0,6,surface,blocked),String(p.x)).toBe(true)
    expect(p.z).toBeCloseTo(123.82)
    expect(ride(p,0,-6,surface,blocked)).toBe(true)
    expect(p.z).toBeCloseTo(129.82)
  }
})

test('the west path to Kerckhoff no longer turns into the low wall',()=>{
  const {surface}=record()
  const path=alignPaths(data.paths)[714][0]
  const blocked=(u,v,wheel)=>obstruction(at,wet,surface,u,v,undefined,!wheel,wheel)
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,c]=path[i]
    const length=Math.hypot(a-x,c-z)
    const p={x,z,yaw:Math.atan2(a-x,z-c)}
    expect(ride(p,0,length,surface,blocked),JSON.stringify([x,z,a,c])).toBe(true)
    expect(p.z).toBeCloseTo(c)
    expect(ride(p,0,-length,surface,blocked)).toBe(true)
    expect(p.x).toBeCloseTo(x)
  }
})

test('the mapped Wilson crossing stays on the concrete between the median beds', () => {
  const [line] = alignPaths(data.paths)[120]
  expect(line[0]).toEqual([-234.03,91.32])
  expect(line.at(-1)).toEqual([-249.79,91.7])
  let count=0
  for (let i=1;i<line.length;i++) {
    const [x,z]=line[i-1], [u,v]=line[i]
    for (let j=0;j<=50;j++) {
      const a=x+j*(u-x)/50
      if(a< -246.24 || a> -238.16)continue
      expect(Math.abs(z+j*(v-z)/50-90.21)).toBeLessThan(.25)
      count++
    }
  }
  expect(count).toBeGreaterThan(12)
})
