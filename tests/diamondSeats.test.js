import { expect, test } from 'vitest'
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3,
} from 'three'
import { diamondSeats, diamondScreens } from '../src/world/athletics/diamondSeats'
import { benchInReach } from '../src/gameplay/benchReach'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { fieldBarrier } from '../src/world/athletics/fields'
import { grid } from './terrainFixture'

const ground=grid.elevation, x0=-204.85
function build(){
  const contacts=createContacts(), seats=[], mesh=[]
  const b=new Batch({contacts,bench(x,z,y,w,d,yaw) {
    const seat={x,z,y,w,d,yaw}
    seats.push(seat)
    contacts.box(x,z,w,d,yaw,y-.65,y+.05,seat)
  }})
  diamondSeats(b,ground)
  diamondScreens(ground,(...args)=>mesh.push(args))
  const blocked=(x,z,r=.22)=>contacts.hits(x,z,r,ground(x,z),ground(x,z)+1.6) ||
    fieldBarrier(x,z,0,r)
  return {b,seats,mesh,contacts,blocked}
}

test('the path beside the third-base line remains open through the turn',()=>{
  const {blocked,contacts}=build()
  for (let z=371;z<380;z+=.2)
    for (const x of [-203.88,-203.26]) expect(blocked(x,z,.53)).toBe(false)
  for(let i=0;i<=20;i++){
    const t=i/20
    expect(blocked(-203.49+7.61*t,379.9+7.36*t,.53)).toBe(false)
  }
  for(const z of [371.62,379.44]) {
    expect(blocked(-207,z)).toBe(true)
    expect(contacts.hits(-205.12,z,.04,ground(-205.12,z)+1,ground(-205.12,z)+1.1)).toBe(true)
    expect(contacts.hits(-205.12,z,.04,ground(-205.12,z)+1.51,ground(-205.12,z)+1.65)).toBe(false)
    expect(contacts.hits(-207,z,.17,ground(-207,z)+1.68,ground(-207,z)+2.05)).toBe(true)
    expect(contacts.hits(-207,z,.17,ground(-207,z)+3.08,ground(-207,z)+3.13)).toBe(false)
  }
})

test('two independent first-row seats face the diamond with reachable centres',()=>{
  const {seats,contacts,blocked}=build()
  expect(seats.length).toBe(2)
  for(const seat of seats){
    const {x,y,z,yaw}=seat
    expect(x).toBeCloseTo(x0,1)
    expect(y-ground(x,z)).toBeCloseTo(.42,1)
    expect(Math.sin(yaw)).toBeCloseTo(1,6)
    expect(blocked(x,z)).toBe(true)
    expect(contacts.hits(x,z,.22,y,y+1.23,seat)).toBe(false)
    expect(blocked(x+.81,z,.33)).toBe(false)
    const reach=benchInReach(seats,{x:x+.81,z},ground(x+.81,z),1.39,
      (a,c,h)=>contacts.hits(a,c,.03,h,h+.1))
    expect(reach).toBe(seat)
  }
  expect(Math.abs(seats[0].z-seats[1].z)).toBeGreaterThan(3.8)
})

test('seven courses line up with the scanned rise, flanked by screened high rails',()=>{
  const {b,mesh}=build(), z=373.28
  for(let k=0;k<7;k++){
    const x=x0-.61*k, height=ground(x0,375.5)+.42+.204*k
    let found=0
    for(let i=0;i<b.count*3;i+=3)
      if(Math.abs(b.p[i]-x)<.18 && Math.abs(b.p[i+1]-height)<.024 && Math.abs(b.p[i+2]-z)<1.92)found++
    expect(found).toBeGreaterThan(0)
  }
  const high=mesh.filter(([x,z,X])=>Math.max(x,X)< -206)
  expect(high.length).toBe(3)
  expect(mesh.length).toBe(5)
  for(const [x,z,X,Z,low,top,H,density,endLow=low] of mesh){
    expect([x,z,X,Z,low,top,H,density,endLow].every(Number.isFinite)).toBe(true)
    expect(ground(x,z)+low).toBeCloseTo(ground(X,Z)+endLow,5)
    expect(ground(x,z)+top).toBeCloseTo(ground(X,Z)+H,5)
    if (Math.max(x,X)<-206) {
      expect(Math.min(ground(x,z)+top,ground(X,Z)+H)).toBeGreaterThan(ground(x,z)+2.5)
    } else {
      expect(top).toBeGreaterThan(1)
      expect(H).toBeLessThan(1.5)
    }
    expect(density).toBeGreaterThan(8)
  }
  const trim=b.trim.reduce((sum,n,i)=>sum+(i%2?n:-n),0)
  expect(b.count/3).toBeLessThan(2100)
  expect((b.count-trim)/3).toBeLessThan(710)
})

test('the simplified bank keeps two legs on each half of every seat',()=>{
  const {b,seats}=build()
  const far=new Uint8Array(b.count).fill(1)
  for(let i=0;i<b.trim.length;i+=2) far.fill(0,b.trim[i],b.trim[i+1])
  for(let k=0;k<7;k++) for(const seat of seats) {
    const x=seat.x-.61*k, y=seat.y+.204*k
    for(const sign of [-1,1]){
      const z=seat.z+sign*(seat.w/2-.21)
      const near=[]
      for(let n=0;n<b.count;n++) {
        if (far[n] && Math.abs(b.p[3*n]-x)<.07 && Math.abs(b.p[3*n+2]-z)<.05)
          near.push(b.p[3*n+1])
      }
      expect(near.some(v=>v<=y-.38 && v>=y-.56)).toBe(true)
      expect(near.some(v=>v>=y-.072 && v<=y-.035)).toBe(true)
    }
  }
})

test('the bank is open between its planks, with round pipe handrails',()=>{
  const {b}=build()
  const mesh=new Mesh(new BufferGeometry(),new MeshBasicMaterial({side:DoubleSide}))
  mesh.geometry.setAttribute('position',new BufferAttribute(b.p.subarray(0,b.count*3),3))
  // A level sight line at shin height over the second and fourth rows
  // runs from the field through to the back guard.
  const base=ground(x0,375.5), back=x0-6*.61-.21
  for(const height of [.29,.7]){
    const ray=new Raycaster(new Vector3(x0+1.5,base+height,372.7),new Vector3(-1,0,0))
    const hit=ray.intersectObject(mesh)[0]
    if(hit) expect(hit.point.x).toBeLessThan(back+.1)
  }
  // An aisle handrail is a round pipe, not a square bar.
  const ring=new Set()
  for(let i=0;i<b.count;i++){
    const [x,y,z]=b.p.subarray(3*i,3*i+3)
    if(x<x0-.3 && x>x0-1.2 && Math.abs(z-376.07)<.03 && y-base>.9) ring.add(Math.round((z-376.07)*1000))
  }
  expect(ring.size).toBeGreaterThan(3)
})
