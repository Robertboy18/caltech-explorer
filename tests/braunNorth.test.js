import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { gymSide } from '../src/world/braun/braunPlaza'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'

function wall(){
  const o=structuredClone(data.buildings.find(b=>b.code==='003'))
  placeBuilding(o,grid.elevation)
  const [x,z]=o.p[24],[X,Z]=o.p[25],len=Math.hypot(X-x,Z-z)
  const a=(X-x)/len,c=(Z-z)/len
  const pos=(u,v,s)=>[x+u*a-c*s,o.base+v,z+u*c+a*s]
  const contacts=createContacts(), parts=[]
  const b={contacts,shape(){},cyl(){}}
  gymSide(b,o,24,len,pos,(u,y,w,h,s,d,t)=>parts.push({u,y,w,h,s,d,t}))
  const blocked=(u,s,r=.22)=>{
    const [x,y,z]=pos(u,0,s)
    return contacts.hits(x,z,r,y-.1,y+1.5)
  }
  return {parts,blocked,pos,o,contacts}
}

test('the banner fabric blocks a flying eye above the clear pedestrian path',()=>{
  const {pos,contacts}=wall()
  for (let i=0;i<5;i++) {
    const [x,y,z]=pos(22.06-3.35*i,0,.7)
    expect(contacts.hits(x,z,.08,y+3.39,y+3.65)).toBe(true)
    expect(contacts.hits(x,z,.08,y+1.52,y+2.66)).toBe(false)
    expect(contacts.hits(x,z,.08,y+4.3,y+4.84)).toBe(false)
  }
})

test('the North Field return has three orange leaves, one vision light and five banners',()=>{
  const {parts,pos}=wall()
  const doors=parts.filter(p=>p.w>.92&&p.w<1.19&&p.h>=2.06&&p.h<2.54&&p.y<1.27&&p.s>.11)
    .sort((a,b)=>b.u-a.u)
  expect(doors).toHaveLength(3)
  expect(pos(doors[0].u,0,0)[0]).toBeCloseTo(-212.18,1)
  expect(doors[1].u).toBeCloseTo(12,0)
  expect(doors[2].u).toBeCloseTo(8.6,0)
  for(const [i,p] of doors.entries()){
    const lites=parts.filter(k=>Math.abs(k.u-p.u)<.45&&k.s>p.s&&k.y>1.26&&k.y<1.81&&k.h>.45&&k.w>.15)
    expect(lites.length).toBe(i===0?1:0)
    expect(parts.some(k=>k.w>1.76&&k.y>2.46&&k.y<2.99&&k.h<.4&&Math.abs(p.u-k.u)<.01)).toBe(true)
  }
  expect(parts.filter(p=>p.y>3&&p.y<4.4&&p.h>.54&&p.w<.1&&p.d>.47)).toHaveLength(5)
  const panes=parts.filter(p=>p.t==='#494b4e'&&p.w>1&&p.h>1.5)
  expect(panes.filter(p=>p.y>4)).toHaveLength(6)
  expect(panes.filter(p=>p.y<4)).toHaveLength(3)
})

test('Braun returns keep the light plaster around the doors and on the sills',()=>{
  const {parts}=wall()
  for (const part of parts) expect(part.t).toMatch(/^#[0-9a-f]{6}$/i)
  const sills=parts.filter(p=>p.w>1.67&&p.w<1.82&&p.h===.1)
  expect(sills.length).toBe(9)
  for(const part of sills)expect(part.t).toBe('#dacbb6')
  const surrounds=parts.filter(p=>p.w===1.72&&p.h>.17)
  expect(surrounds).toHaveLength(3)
  for(const panel of surrounds)expect(panel.t).toBe('#dacbb6')
})

test('two short handrails stop a rider at the steel, leaving both approaches and the gym walk open',()=>{
  const {blocked}=wall()
  for (const door of [22.06,12.01]) {
    expect(blocked(door,1.33,.15)).toBe(true)
    expect(blocked(door+1.12,.77,.14)).toBe(true)
    expect(blocked(door,.81)).toBe(false)
    expect(blocked(door-3.18,1.26)).toBe(false)
    for(let i=0;i<=30;i++)expect(blocked(door-i*.11,.821)).toBe(false)
  }
  for(let i=0;i<=360;i++)expect(blocked(i*.1,2.62,.61)).toBe(false)
})
