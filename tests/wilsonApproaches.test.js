import { test, expect } from 'vitest'
import { streetFace, streetGardens } from '../src/world/wilson/wilsonLabs'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { ride, passableStep } from '../src/gameplay/motion'
import { grid, survey } from './terrainFixture'
import { createContacts } from '../src/gameplay/contacts'

import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { obstruction } from '../src/gameplay/navigation'
import data from '../public/data/campus.json'

const g = grid.elevation
const buildings = structuredClone(
  data.buildings.filter((b) => ['021', '027', '027A', '029'].includes(b.code)),
)
for (const o of buildings) placeBuilding(o, g)
const at = buildingIndex(buildings)
const dry = () => false
const steps = stepIndex(),
  contacts = createContacts()
const boxes = []
streetGardens(
  {
    steps,
    contacts,
    box(...a) {
      boxes.push(a)
    },
    cyl() {},
    shape() {},
    quad() {},
    tread(...a) {
      steps.add(...a)
    },
  },
  g,
)
const surface = walkingSurface(survey, g, steps)
surface.contacts = contacts

// Include the wall fittings in the clearance envelope. Their mesh is a
// different batch from the stair guards used for ground collision.
function portal(){
  const b=buildings.find(o=>o.code==='027')
  const front=-212.17, parts=[]
  const pos=(u,h,r)=>[front-r,b.base+h,56.31+u]
  function collect(x,y,z,w,h,d,color,angle,roll=0){
    const c=Math.abs(Math.cos(roll)),s=Math.abs(Math.sin(roll))
    parts.push({x,y,z,w:d,h:h*c+w*s,d:w*c+h*s,color})
  }
  streetFace({box:collect,contacts},b,0,21.55,()=>{},(u,h,w,H,r,d,color)=>{
    collect(...pos(u,h,r),w,H,d,color)
  },pos,g)
  return parts
}
const wallFittings=portal()

test('both lanterns have a continuous mounting bracket back to the facade',()=>{
  for (const side of [-1,1]){
    const fittings=wallFittings.filter(p=>Math.abs(p.z-64.56-side*2.03)<.04 && p.color==='#325c52')
    const arm=fittings.find(p=>p.w>.3 && p.h<.08)
    expect(arm).toBeDefined()
    expect(fittings.some(p=>p.x+p.w/2>= -212.17 && p.x-p.w/2<=arm.x+arm.w/2 &&
      Math.abs(arm.y-p.y)<(p.h+arm.h)/2)).toBe(true)
  }
})

test('both lanterns give a passing rider at least 2.1 m of headroom',()=>{
  const parts=wallFittings
  for(const sign of [-1,1]){
    const lantern=parts.filter(p=>Math.abs(p.z-64.56-sign*2.03)<.31 && p.x-p.w/2< -212.46)
    expect(lantern.length).toBeGreaterThan(7)
    expect(contacts.hits(-212.67,64.56+sign*2.03,.12,4,4.2)).toBe(true)
    expect(contacts.hits(-212.67,64.56+sign*2.03,.36,1.38,3.48)).toBe(false)
    for(const p of lantern) expect(p.y-p.h/2-surface(-212.79,p.z),JSON.stringify(p)).toBeGreaterThan(2.1)
  }
})

test('landing, sides and ceiling reach the backing without an open seam',()=>{
  const parts=wallFittings
  const back=parts.find(p=>p.color==='#615143' && p.w<.1)
  const join=back.x-back.w/2
  const returns=parts.filter(p=>p.w>1 && (p.color==='#b69c80' || p.color==='#615143'))
  expect(returns).toHaveLength(3)
  for(const p of returns) expect(p.x+p.w/2).toBeGreaterThan(join)
  expect(steps.height(join,64.56,0)).toBeCloseTo(1.38,3)
})

// In the closer Wilson view, a low wall, not a tread, faces the sidewalk.
// Check both side flights, both lanes and the turn onto the common landing.
test.each([-1,1])('Kerckhoff side %i has three rises, wheel clearance and a guarded return', side=>{
  const x=-213.38, z=64.56, foot=z+side*3.74
  const whole=(u,v,wheel)=>obstruction(at,dry,surface,u,v,undefined,true,wheel)
  const forward=side===1 ? 0 : Math.PI
  for(const k of [-1,1]) {
    const lane=x+k*.59
    const edge=x+k*1.19
    const bottom=g(x,foot)
    expect(boxes.filter(([u,y,a,w,h,d])=>Math.abs(lane-u)<w/2 &&
      Math.abs(foot-a)<d/2 && y+h/2>surface(lane,foot-side*.001)+.022)).toHaveLength(0)
    for(let i=0;i<3;i++) {
      const v=foot-side*(i+.5)*.4
      expect(surface(lane,v)).toBeCloseTo(bottom+(1.38-bottom)*(i+1)/3,3)
      expect(steps.blocked(edge,v,.22)).toBe(true)
      expect(steps.blocked(x,v,.22)).toBe(false)
      expect(Boolean(whole(lane,v))).toBe(false)
      expect(boxes.filter(([u,y,a,w,h,d])=>Math.abs(lane-u)<w/2 &&
        Math.abs(v-a)<d/2 && y+h/2>surface(lane,v)+.022)).toHaveLength(0)
    }
    let previous=surface(lane,foot+side*.25)
    for(let u=-.25;u<=3.74;u+=.004) {
      const top=surface(lane,foot-side*u)
      expect(passableStep(previous,top)).toBe(true)
      if(u>=1.2) expect(Math.abs(top-1.38)).toBeLessThan(.01)
      previous=top
    }
    const rider={x:lane,z:foot+side*.25,yaw:forward}
    expect(ride(rider,0,3.99,surface,whole)).toBe(true)
    expect(rider.z).toBeCloseTo(z)
    expect(rider.x).toBeCloseTo(lane)
    expect(ride(rider,0,-3.99,surface,whole)).toBe(true)
    expect(rider.z).toBeCloseTo(foot+side*.25)
    expect(steps.blocked(lane,z,.22)).toBe(false)
    // The west parapet guards one side, the building the other.
    expect(boxes.some(([u,y,v,w,h,d])=>Math.abs(u-edge)<.24 && y+h/2>1.4 &&
      Math.abs(v-foot+side*.6)<d/2)).toBe(true)
  }
  const p={x,z:foot+side*.25,yaw:forward}
  expect(ride(p,0,3.99,surface,whole)).toBe(true)
  expect(ride(p,Math.PI/2-forward,0,surface,whole)).toBe(true)
  expect(ride(p,0,1.06,surface,whole)).toBe(true)
  expect(p.x).toBeCloseTo(-212.32)
  expect(ride(p,0,-1.06,surface,whole)).toBe(true)
  expect(ride(p,forward-Math.PI/2,0,surface,whole)).toBe(true)
  expect(ride(p,0,-3.99,surface,whole)).toBe(true)
  expect(p.z).toBeCloseTo(foot+side*.25)
})

test('the flower bed and stone rail stop frontal shortcuts and the recessed doors remain solid',()=>{
  expect(contacts.hits(-215.293,64.56,.22,.94,2.82)).toBe(true)
  expect(contacts.hits(-214.765,68.20,.001,1.82,2.27)).toBe(true)
  for (const z of [61.9,64.56,67.2]) {
    expect(contacts.hits(-214.74,z,.22,1.1,2.7)).toBe(true)
    expect(obstruction(at,dry,surface,-214.74,z)).toBe(true)
  }
  const stop=(u,v,wheel)=>obstruction(at,dry,surface,u,v,undefined,true,wheel)
  const p={x:-217.48,z:64.56,yaw:Math.PI/2}
  expect(ride(p,0,4.3,surface,stop)).toBe(false)
  expect(p.x).toBeLessThan(-215.64)
  expect(surface(-211.72,64.56)).toBeCloseTo(1.38)
  expect(Boolean(obstruction(at,dry,surface,-211.72,64.56))).toBe(false)
  expect(Boolean(obstruction(at,dry,surface,-210.64,64.56))).toBe(true)
  expect(Boolean(obstruction(at,dry,surface,-211.72,66))).toBe(true)
})

test.each([
  ['Merkin', -215.55, 42, 2.015, -210, 5, 2.81],
  ['Church', -215.15, 20.35, 2.47, -212.6, 5, 2.84],
  ['South Mudd', -230, 182.18, -0.08, -221.5, 5, 1.835],
])(
  '%s has distinct rises, continuous landing, clear lanes and matching rail guards',
  (name, x, z, top, end, n, edge) => {
    const width = name === 'South Mudd' ? 2 : 0.36 * n
    for (const k of [-1, 1]) {
      const lane = z + (k * edge) / 2
      const bottom = g(x, z)
      for (let i = 0; i < n; i++)
        expect(surface(x + ((i + 0.5) * width) / n, lane)).toBeCloseTo(
          bottom + ((top - bottom) * (i + 1)) / n,
          3,
        )
      let y = surface(x - 0.03, lane)
      for (let u = x - 0.02; u <= end; u += 0.004) {
        const v = surface(u, lane)
        expect(passableStep(y, v)).toBe(true)
        if (u >= x + width) expect(Math.abs(v - top)).toBeLessThan(0.01)
        y = v
      }
      const p = { x: x - 0.25, z: lane, yaw: Math.PI / 2 }
      const stop = (u, v) => steps.blocked(u, v, 0.365)
      expect(ride(p, 0, end - p.x, surface, stop)).toBe(true)
      expect(p.x).toBeCloseTo(end)
      expect(ride(p, 0, x - 0.25 - end, surface, stop)).toBe(true)
      expect(p.x).toBeCloseTo(x - 0.25)
      // The full pavement reaches the wall. The axle stops short by the
      // wheelbase and the tyre clearance, including when reversing.
      const close = name === 'Church' ? -212.96 : end
      const whole = (u, v, wheel) =>
        stop(u, v) || obstruction(at, dry, surface, u, v, undefined, true, wheel)
      expect(ride(p, 0, close - p.x, surface, whole)).toBe(true)
      expect(p.x).toBeCloseTo(close)
      expect(ride(p, 0, x - 0.25 - close, surface, whole)).toBe(true)
      expect(p.x).toBeCloseTo(x - 0.25)
      expect(steps.blocked(x + width / 2, z + k * edge, 0.22)).toBe(true)
      expect(
        boxes.some(
          ([u, y, v, w]) =>
            Math.abs(u - x - width / 2) < 0.05 &&
            Math.abs(v - z - k * edge) < 0.02 &&
            w > width - 0.1,
        ),
      ).toBe(true)
    }
    expect(steps.blocked(x + width / 2, z, 0.22)).toBe(true)
    expect(steps.blocked(end, z, 0.22)).toBe(false)
  },
)

test('the Merkin landing meets the patio at millimetre precision', () => {
  for (let x = -212.02; x <= -211.97; x += 0.001) expect(surface(x, 43.4)).toBeCloseTo(2.015, 4)
})

test('South Mudd has one flight, with cheek walls beside the lower steps and a level old site', () => {
  for (const z of [180.15, 184.21]) expect(contacts.hits(-229, z, 0.01, -0.62, 0.45)).toBe(true)
  for (const x of [-223.85, -223, -222.18, -221.8]) expect(surface(x, 182.18)).toBeCloseTo(-0.08, 2)
  expect(steps.blocked(-223, 182.18, 0.52)).toBe(false)
})

test('the paired Church planters guard the trees and leave the front path open', () => {
  for (const z of [15.25, 25.45]) {
    expect(contacts.hits(-214, z, 0.37, g(-214, z), g(-214, z) + 2)).toBe(true)
    expect(contacts.hits(-216.55, z, 0.37, g(-216.55, z), g(-216.55, z) + 2)).toBe(false)
    expect(contacts.hits(-214, z, 0.37, 3.35, 4.11)).toBe(false)
  }
})
