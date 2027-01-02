import { expect, test } from 'vitest'
import { roadFronts, roadWalks } from '../src/world/grounds/roadFronts'
import { createContacts } from '../src/gameplay/contacts'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { ground as shared, arrivalLevel, staticBlock } from '../rooms/playfield'
import { acceptMove } from '../rooms/motion'
import { teammateLanding } from '../rooms/teleport'
import { createWorld } from '../rooms/world'
import { passableStep, canRide, ride } from '../src/gameplay/motion'
import { landing } from '../src/wayfinding/landings'
import { residenceFloor } from '../src/world/bechtel/northResidence'
import { placeBuilding } from '../src/world/kit/foundations'
import { occupied } from '../src/gameplay/geo'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import data from '../public/data/campus.json'
import { grid, survey } from './terrainFixture'

const o=structuredClone(data.buildings.find(b=>b.code==='085'))
placeBuilding(o,grid.elevation)
const g=grid.elevation, base=g(200,-190)
const at=(x,z,h)=>occupied([o],x,z,h)
const dry=()=>false
const steps=stepIndex(), contacts=createContacts(), seats=[], boxes=[]
roadFronts({steps,contacts,box(...a){boxes.push(a)},beam(...a){boxes.push(a)},cyl(){},shape(){},tread:steps.add,
  bench:(...args)=>seats.push(args)},g)
const ground=Object.assign(walkingSurface(survey,g,steps),{contacts})
const bottom=[200.8125,-187.37], top=[202.6875,-187.37]
const flights=[bottom,[200.8125,-192.35],[202.6875,-192.35],top]
const route=[[217,-189.34],[202.75,-189.34],top,bottom]
const blocked=(floor,x,z,bike,wheel)=>!!obstruction(at,dry,floor,x,z,undefined,bike,wheel)

function walk(floor,p,points){
  const heights=[]
  for(const [X,Z] of points){
    const {x,z}=p, n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.048))
    let last=floor(x,z)
    for(let j=1;j<=n;j++){
      const a=x+(X-x)*j/n, c=z+(Z-z)*j/n
      const y=floor(a,c)
      expect(blocked(floor,a,c),[a,c,y].join()).toBe(false)
      expect(passableStep(last,y)).toBe(true)
      expect(Math.abs(y-last)).toBeLessThan(.18)
      p.x=a
      p.z=c
      last=floor(a,c)
      expect(last).toBeCloseTo(y)
      heights.push(y)
    }
  }
  return heights
}

test('the #085 route follows the mapped ramp and turns under the return to the door',()=>{
  const [[[x,z]]]=landing({code:'085'})
  expect(Math.abs(z+189.34)).toBeLessThan(.12)
  expect(x).toBeGreaterThan(203.8)
  expect(x).toBeLessThan(209)
  const p={x:217,z:-189.34}, floor=residenceFloor(ground,p)
  const ys=walk(floor,p,route)
  expect(ys.at(-1)).toBeCloseTo(base)
  expect(Math.max(...ys)).toBeLessThan(base+.04)
  const out=walk(floor,p,route.toReversed())
  expect(out.at(-1)).toBeCloseTo(g(217,-189.34))
  expect(roadWalks.some(([l,t,w,d])=>210>=l&&210<l+w&&-194>=t&&-194<t+d)).toBe(false)
})

test('the rail returns stop side crossings while both wheels fit between them',()=>{
  for(const side of [-1,1]){
    expect(blocked(ground,211,-189.34+side*.93)).toBe(true)
    for(let x=204;x<=217;x+=.08)
      expect(canRide(x,-189.34+side*.32,side*Math.PI/2,ground,
        (a,c,wheel)=>blocked(ground,a,c,true,wheel)),[x,side].join()).toBe(true)
  }
  expect(seats.some(([x,z])=>Math.abs(x-209)<.9 && Math.abs(z+186.1)<.6)).toBe(true)
})

test('the recess is open below a solid soffit and two landings',()=>{
  expect(at(201,-192,6.3)).toBeFalsy()
  expect(at(201,-194,6.3)).toBeTruthy()
  expect(at(199.5,-189,6.3)).toBeTruthy()
  expect(flightBlocked(at,dry,ground,201,-187.25,5.78)).toBeTruthy()
  expect(flightBlocked(at,dry,ground,201,-187.25,3.4)).toBeFalsy()
  expect(flightBlocked(at,dry,ground,201,-187.25,9.6)).toBeTruthy()
})

test('two visitors can cross at different heights and a jump remembers only the chosen level',()=>{
  const p={x:bottom[0],z:bottom[1]}, floor=residenceFloor(ground,p)
  const ys=walk(floor,p,flights)
  expect(ys.at(-1)).toBeCloseTo(base+4)
  expect(floor.level()).toBe(1)
  const q={...p}, lower=residenceFloor(ground,q)
  expect(lower(q.x,q.z)).toBe(g(q.x,q.z))
  lower.restore(1)
  expect(lower(q.x,q.z)).toBeCloseTo(base+4)
  q.x=214
  expect(lower(q.x,q.z)).toBeCloseTo(g(q.x,q.z))
  q.x=p.x
  expect(lower(q.x,q.z)).toBe(g(q.x,q.z))
  expect(walk(floor,p,flights.toReversed()).at(-1)).toBeCloseTo(base)
})

test('a rider can make the turn and reverse from the upper door to the apron',()=>{
  const p={x:bottom[0],z:-187.53,yaw:0}, floor=residenceFloor(ground,p)
  const pedal=(a,d)=>ride(p,a,d,floor,(x,z,wheel)=>blocked(floor,x,z,!wheel,wheel))
  const arc=Math.PI/96
  expect(pedal(0,4.05)).toBe(true)
  for(let j=0;j<96;j++)expect(pedal(arc,.9375*arc),'turn '+j).toBe(true)
  expect(p.x).toBeCloseTo(top[0],2)
  expect(pedal(0,4.05)).toBe(true)
  expect(floor(p.x,p.z)).toBeCloseTo(base+4)
  expect(pedal(0,-4.05)).toBe(true)
  for(let j=0;j<96;j++){
    expect(pedal(0,-.9375*arc),'reverse '+j).toBe(true)
    expect(pedal(-arc,0),'pivot '+j).toBe(true)
  }
  expect(pedal(0,-4.05)).toBe(true)
  expect(floor(p.x,p.z)).toBeCloseTo(g(p.x,p.z))
})

test('a teammate jump keeps the chosen CES landing, including the entrance below it',()=>{
  const pose=(x,z,y)=>({x,z,y,mode:0,room:'',yaw:0,pitch:0,sitting:false})
  const a={id:1,pose:pose(-26,-28,0)}, b={id:2}
  const s={world:createWorld(Date.UTC(2026,11,20,22)),players:[a,b],carts:[]}
  for(const [x,z,v] of [[202.68,-187.37,4],[202.68,-187.37,0],[202.69,-189.22,3.5],[200.79,-187.46,4]]){
    for(const yaw of [1.57,0,-1.57,Math.PI,2.13]){
      b.pose={...pose(x,z,base+v),yaw}
      const hit=teammateLanding(s,a,b,1000)
      expect(hit,[x,z,v,yaw].join()).toBeDefined()
      const floor=residenceFloor(ground,hit)
      floor.restoreHeight(hit.y)
      expect(floor(hit.x,hit.z)).toBeCloseTo(hit.y,1)
      expect(Math.abs(hit.y-b.pose.y)).toBeLessThan(.56)
      expect(blocked(floor,hit.x,hit.z)).toBe(false)
      const spawn=acceptMove(s,a,{...b.pose},2000,true)
      expect(spawn.correct).toBe(true)
      const at=spawn.pose
      expect(Math.abs(at.y-hit.y)).toBeLessThan(.56)
      const next=residenceFloor(ground,at)
      next.restoreHeight(at.y)
      expect(next(at.x,at.z)).toBeCloseTo(at.y,1)
      expect(blocked(next,at.x,at.z)).toBe(false)
    }
  }
})

test('the baked engineering steps and path agree with actual foot support',()=>{
  for(const x of [200.8125,202.6875])for(let z=-192.96;z< -186.8;z+=.038){
    expect(staticBlock(x,z),[x,z].join()).toBe(false)
    expect(arrivalLevel(x,z),[x,z].join()).toBeCloseTo(ground(x,z),1)
  }
  expect(staticBlock(211,-190.27)).toBe(true)
  expect(shared(202.68,-187.36)).toBeCloseTo(ground(202.68,-187.36),1)
})

test('both steel stringers enclose the concrete ends and meet the end rails',()=>{
  const sloped=boxes.filter(b=>Math.abs(b[9])>.55)
  expect(sloped.length).toBeGreaterThanOrEqual(8)
  for(const edge of [199.875,201.75,203.625]){
    const side=sloped.filter(([x])=>Math.abs(x-edge)<.15)
    expect(side.some(([x,,,w,h])=>Math.abs(x-edge)<w/2 && h>.21)).toBe(true)
    for(const [,y,,,h,d,,,,angle] of side.filter(b=>b[4]<.085)){
      expect(y-base+d/2*Math.sin(angle)).toBeCloseTo(3.04,1)
    }
  }
  const returnPosts=boxes.filter(([x,,z,w,h])=>x>199.7&&x<204&&z===-191.375&&w<.09&&h>.96)
  expect(returnPosts).toHaveLength(4)
  for(const [,y,,,h] of returnPosts)expect(y-h/2).toBeCloseTo(base+2,1)
  expect(contacts.hits(210.5,-183.92,.25,1.4,2.8)).toBe(true)
})

function arrivals(x,z,y,yaw,mode=0) {
  const pose={x,z,y,yaw,mode,room:'',pitch:0,sitting:false}
  const a={id:1,pose:{...pose,x:-26,z:-28,y:0,mode:0}}, b={id:2,pose}
  const s={world:createWorld(Date.UTC(2026,11,20,22)),players:[a,b],carts:[]}
  return {jump:()=>teammateLanding(s,a,b,1000),spawn:()=>acceptMove(s,a,{...pose},2000,true)}
}

test('a substitute upper bike fits between the real walls and can roll away',()=>{
  const spawn=arrivals(200.6,-187.2,base+4,1.57,2).spawn()
  expect(spawn.correct).toBe(true)
  const at=spawn.pose, floor=residenceFloor(ground,at)
  floor.restoreHeight(at.y)
  const clear=(x,z,wheel)=>blocked(floor,x,z,!wheel,wheel)
  expect(canRide(at.x,at.z,at.yaw,floor,clear)).toBe(true)
  expect([.12,-.12].some(d=>ride({...at},0,d,floor,clear))).toBe(true)
})

test('the shared survey covers the low Caltech sign across a tile boundary',()=>{
  const landing=arrivals(212.1,-183.5,g(212.1,-183.5),1.57).jump()
  expect(landing).toBeDefined()
  expect(blocked(ground,landing.x,landing.z)).toBe(false)
  expect(staticBlock(210.5,-183.5)).toBe(true)
})

test('a jump to the lower CES flight finds an adjacent clear tread',()=>{
  const x=200.6,z=-190.3
  const location=arrivals(x,z,ground(x,z),.79).jump()
  expect(location).toBeDefined()
  expect(Math.hypot(location.x-x,location.z-z)).toBeGreaterThan(.58)
  expect(Math.abs(location.y-ground(x,z))).toBeLessThan(.55)
  expect(blocked(ground,location.x,location.z)).toBe(false)
})
