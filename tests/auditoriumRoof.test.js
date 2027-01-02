import {expect, test} from 'vitest'
import {parseView,viewLink} from '../src/app/viewPose'
import campus from '../public/data/campus.json'
import {placeBuilding} from '../src/world/kit/foundations'
import {buildingIndex, roofAt, settledAltitude} from '../src/gameplay/geo'
import {flightBlocked} from '../src/gameplay/navigation'
import {flightBlock} from '../rooms/playfield'
import {grid} from './terrainFixture'
import {auditoriumBarrier, deck} from '../src/world/beckman/beckman'
import {landmark} from '../src/world/kit/campus'

const o=structuredClone(campus.buildings.find(o=>o.code==='091'))
placeBuilding(o,grid.elevation)
const at=buildingIndex([o])
const x=-22,z=-165.6,ground=()=>deck
const dry=()=>false

test('roof follows the surveyed radial fall and the double crown',()=>{
  for (const [r,h] of [[1,17.52],[10,14.55],[18,11.91],[22,10.57],[23.4,9.97],[25,9.95]]){
    expect(Math.abs(roofAt(o,x+r,z)-deck-h),String(r)).toBeLessThan(.145)
    expect(at(x+r,z,deck+h-.12),String(r)).toBe(o)
  }
  expect(roofAt(o,x,z)).toBeGreaterThan(deck+20.35)
  expect(at(x+26,z,deck+9.82)).toBeUndefined()
  expect(at(x+20,z,deck+2)).toBeUndefined()
  expect(at(x+20,z,deck+12)).toBeUndefined()
  expect(settledAltitude(at,ground,{x:x+20,z,alt:2})).toBe(2)
  expect(settledAltitude(at,ground,{x:x+20,z,alt:10})).toBeCloseTo(13.25,1)
})

test('low flight passes under the eave but cannot cross its soffit',()=>{
  for(const [r,h,blocked] of [[19.1,2,false],[20.46,9.58,true],[20,10.5,true],[20,12.75,false],[22.5,10,true],[17,13.9,false],[0,20,true],[0,22.9,false]]){
    const y=deck+h
    expect(!!flightBlocked(at,dry,ground,x+r,z,y),'browser '+r+' '+h).toBe(blocked)
    expect(flightBlock({x:x+r,z,y}),'room '+r+' '+h).toBe(blocked)
  }
})

test('the west ticket sill projects beyond the wall but leaves an aisle',()=>{
  expect(auditoriumBarrier(x-18.43,z,1.4,.22)).toBe(true)
  expect(auditoriumBarrier(x-18.86,z,1.4,.22)).toBe(false)
})

test('a single tall entrance faces the Mall, and no glass stack faces north',()=>{
  const tall=[]
  landmark({box(u,y,v,w,h,d){
    if(h>5 && Math.hypot(x-u,z-v)<19 && Math.hypot(x-u,z-v)>17)tall.push([u,v])
  },count:0,cyl(){},shape(){},quad(){},fine(){}},o)
  expect(tall.length).toBeGreaterThan(0)
  for (const [u,v] of tall) {
    expect(Math.abs(u-x)).toBeLessThan(2.1)
    expect(v-z).toBeGreaterThan(17)
  }
})

test('roof seams lie flat, taper below the finial and do not cross each other',()=>{
  const seams=[]
  landmark({box(...b){if(b[6]==='#dedaca')throw new Error('raised seam')},
    count:0,cyl(){},shape(){},quad(a,b,c,d,tint){if(tint==='#dedaca')seams.push([a,b,c,d])},
    fine(draw){draw()}},o)
  expect(seams.length).toBeGreaterThanOrEqual(64)
  for(const q of seams)for(const [u,h,v] of q) {
    const r=Math.hypot(u-x,v-z)
    expect(r).toBeGreaterThan(1)
    expect(h).toBeGreaterThan(roofAt(o,u,v))
    expect(h).toBeLessThan(roofAt(o,u,v)+.02)
  }
})

test('saved flight just above the thin eave resumes clear of the lower camera probe',()=>{
  for(let i=0;i<256;i++){
    const t=i*Math.PI/128
    const u=x+23.31*Math.sin(t), v=z+23.31*Math.cos(t)
    const alt=deck+11.411-grid.elevation(u,v)
    expect(!!flightBlocked(at,dry,grid.elevation,u,v,deck+11.411)).toBe(false)
    const link=viewLink('',{x:u,z:v,yaw:0,pitch:0,mode:1,alt})
    const pose=parseView(link)
    const h=settledAltitude(at,grid.elevation,pose)+grid.elevation(pose.x,pose.z)
    expect(!!flightBlocked(at,dry,grid.elevation,pose.x,pose.z,h),link).toBe(false)
  }
  // A daylight opening and a flight just below the eave stay in place.
  for(const [r,alt] of [[24.3,9.75],[22.5,7.7]]){
    expect(settledAltitude(at,ground,{x:x+r,z,alt})).toBe(alt)
  }
})

test('a legal flight above either crown step survives centimetre packing',()=>{
  const pack=n=>Math.round(n*100)/100
  for(const [r,y] of [[.082,26.08],[.442,25.43],[23.302,deck+11.412],[1.442,deck+17.85-1.442*.33+1.451]]){
    for(let i=0;i<64;i++){
      const u=x+r*Math.sin(i*Math.PI/32), v=z+r*Math.cos(i*Math.PI/32)
      expect(!!flightBlocked(at,dry,ground,u,v,y)).toBe(false)
      expect(flightBlock({x:pack(u),z:pack(v),y:pack(y)}),r+' at '+i).toBe(false)
    }
  }
  for(const [r,y] of [[.06,26.08],[.42,25.43],[23.28,deck+11.412]])
    expect(flightBlock({x:x+r,z,y})).toBe(true)
})

test('low flight stops at the projecting doors and glass over them',()=>{
  for(const h of [1.45,4,8]){
    for(const [u,v,blocked] of [[.85,18.04,true],[1.7,18.21,true],[.85,18.6,false],[2.22,18.21,false]]){
      const pose={x:x+u,z:z+v,y:deck+h}
      expect(!!flightBlocked(at,dry,ground,pose.x,pose.z,pose.y),JSON.stringify(pose)).toBe(blocked)
      expect(flightBlock(pose)).toBe(blocked)
    }
  }
})

test('the terrain triangles remain below every sector of the ivory paving',()=>{
  for(let i=0;i<2048;i++){
    const t=i*Math.PI/1024
    for(const r of [18.2,21,23.25,23.99])
      expect(grid.elevation(x+r*Math.sin(t),z+r*Math.cos(t)),i+' '+r).toBeLessThan(deck-.006)
  }
})

test('restoration checks the entire flight interval and preserves a low approach',()=>{
  for(const [r,alt,side] of [[25.1,10.5,'above'],[24.9,10.6,'above'],[23.9,9.31,'open'],[24.9,9.4,'below'],
                             [25.1,9.31,'below'],[23.31,11.4,'above'],[24.3,10,'open']]){
    const h=settledAltitude(at,ground,{x:x+r,z,alt})
    expect(!!flightBlocked(at,dry,ground,x+r,z,deck+h),r+' '+alt).toBe(false)
    if(side==='above') expect(h).toBeGreaterThan(11.4)
    if(side==='below') expect(h).toBeCloseTo(9.29,1)
    if(side==='open') expect(h).toBe(alt)
  }
  // Use Dabney's actual occupancy at a point on the short wing. A
  // stub at z=0 used to report a hit even at the 4.8 m clear boundary.
  const shortWing=structuredClone(campus.buildings.find(b=>b.code==='040'))
  placeBuilding(shortWing,grid.elevation)
  const wing=buildingIndex([shortWing]),base=shortWing.base
  expect(wing(20,51,base+4.79)).toBe(shortWing)
  expect(wing(20,51,base+4.8)).toBeUndefined()
  expect(flightBlocked(wing,dry,()=>base,20,51,base+5.8)).toBeFalsy()
  expect(settledAltitude(wing,()=>base,{x:20,z:51,alt:5.8})).toBe(5.8)
  expect(settledAltitude(wing,()=>base,{x:20,z:51,alt:5.79})).toBeCloseTo(6.8)
})

test('just outside the drum and the outer edge, packing cannot turn a clear pose into a hit',()=>{
  const pack=n=>Math.round(n*100)/100
  for(const [r,y] of [[18.004,7.63],[25.204,14.82]]){
    let clear=0
    for(let i=0;i<512;i++){
      const u=x+r*Math.sin(i*Math.PI/256),v=z+r*Math.cos(i*Math.PI/256)
      if(flightBlocked(at,dry,ground,u,v,y)) continue
      clear++
      expect(flightBlock({x:pack(u),z:pack(v),y}),r+' '+i).toBe(false)
    }
    expect(clear).toBeGreaterThan(380)
  }
})

test('a link to a low flight beside the wall stays on that side of the wall',()=>{
  let accepted=0
  for(let i=0;i<512;i++){
    const t=i*Math.PI/256, u=x+18.004*Math.sin(t), v=z+18.004*Math.cos(t)
    const alt=4.0323164
    if(flightBlocked(at,dry,ground,u,v,deck+alt))continue
    accepted++
    const link=viewLink('',{x:u,z:v,alt,yaw:t,pitch:.12,mode:1})
    const pose=parseView(link)
    expect(settledAltitude(at,ground,pose),link).toBeCloseTo(alt,5)
    expect(!!flightBlocked(at,dry,ground,pose.x,pose.z,deck+pose.alt)).toBe(false)
  }
  expect(accepted).toBeGreaterThan(380)
})
