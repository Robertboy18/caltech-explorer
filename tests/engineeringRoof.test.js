import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { inside, occupied, roofAt } from '../src/gameplay/geo'
import { flightRoofs } from '../src/world/galcit/flightRoofs'
import { northHolliston } from '../src/world/north/northHolliston'

const ces=structuredClone(data.buildings.find(o=>o.code==='085'))
placeBuilding(ces,grid.elevation)

test('CES roof steps agree with the four B23 planes and parapets',()=>{
  for(const [x,z,h] of [
    [162,-177,10.93],[177,-158,5.72],[201,-184,9.68],[191,-176,6.24],
    [206.64,-183,10.95],[206.65,-176,7.5],[181,-152.64,7],[153,-195,12.1],
  ]){
    expect(roofAt(ces,x,z)).toBeCloseTo(h,2)
    expect(occupied([ces],x,z,h+.42)).toBeTruthy()
    expect(occupied([ces],x,z,h+.48)).toBeFalsy()
  }
  expect(ces.top).toBeCloseTo(12.1)
})

test('four roof sections cover the footprint once and close each internal height change',()=>{
  const fields=ces.lab.fields
  expect(fields).toHaveLength(4)
  for(let x=152.89;x<207;x+=.61)for(let z=-199.45;z< -149;z+=.607){
    const count=fields.filter(f=>inside(f.ring,x,z)).length
    if(count!==Number(inside(ces.p,x,z)))throw Error('CES roof '+[x,z,count])
  }
  const covers=[], walls=[]
  flightRoofs({
    vertex:(x,y,z)=>covers.push(y),
    quad:(a,b,c,d)=>walls.push([a,b,c,d]),
    box(){},fine:fn=>fn(),
  },ces)
  expect([...new Set(covers)].sort((a,b)=>a-b)).toEqual([5.72,6.24,9.68,10.93])
  for(const [x,z,h,y] of [[173.96,-155,5.72,10.93],[173.96,-170,9.68,10.93],
    [179,-161.8,5.72,9.68],[182.27,-176,6.24,9.68],[199,-180,6.24,9.68]]){
    const found=walls.some(pts=>{
      const min=i=>Math.min(...pts.map(p=>p[i])),max=i=>Math.max(...pts.map(p=>p[i]))
      return min(1)<=h && max(1)>=y && min(0)<=x && max(0)>=x && min(2)<=z && max(2)>=z
    })
    expect(found,[x,z].join()).toBe(true)
  }
})

test('the upper Holliston light has one unbroken row of four panes inside the tall section',()=>{
  const boxes=[], walls=[]
  const start=ces.p[12][1], length=start-ces.p[13][1]
  northHolliston({box(){},quad(){}},ces,12,length,
    (u,v,w,h)=>walls.push([start-u,start-u-w,v+ces.base+h]),
    (u,v,w,h,s,d,c)=>boxes.push({z:start-u,y:v+ces.base,w,h,s,d,c}),
    (u,v,s)=>[206.67+s,ces.base+v,start-u],grid.elevation)
  const window=boxes.find(b=>b.s>.1&&b.w>4&&b.h>2)
  expect(window.w).toBeCloseTo(5,0)
  expect(window.h).toBeCloseTo(2.8,0)
  expect(window.z).toBeCloseTo(-183.25,1)
  expect(boxes.filter(b=>b.w<.1&&b.h>2.8&&b.d>.12)).toHaveLength(5)
  expect(boxes.some(b=>b.w>4&&b.h<.1&&b.s>.14)).toBe(false)
  for(const [z,h] of [[-176,6.24],[-183,9.68]]){
    const tops=walls.filter(([a,c])=>z<=a&&z>=c).map(w=>w[2])
    expect(Math.max(...tops)).toBeCloseTo(h,2)
  }
})

test.each([[7,178.135,-151.5,5.61],[9,193.26,-171,6.13]])('the canopy on CES face %s has thin flight contacts',(i,x,z,h)=>{
  const contacts=createContacts()
  const [a,c]=ces.p[i], [A,C]=ces.p[i+1]
  const w=Math.hypot(A-a,C-c), dx=(A-a)/w, dz=(C-c)/w
  const pos=(u,v,s)=>[a+u*dx-s*dz,ces.base+v,c+u*dz+s*dx]
  northHolliston({contacts},ces,i,w,()=>{},()=>{},pos,grid.elevation)
  expect(contacts.hits(x,z,.04,h-.05,h+.05)).toBe(true)
  expect(contacts.hits(x,z,.36,ces.base,ces.base+2.1)).toBe(false)
  expect(contacts.hits(x,z,.22,h+.31,h+1)).toBe(false)
})
