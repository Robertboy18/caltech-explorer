import { test, expect } from 'vitest'
import { grid } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach } from '../src/gameplay/benchReach'
import { fieldBarrier } from '../src/world/athletics/fields'
import { fieldSprig } from '../src/world/athletics/fieldGarden'
import { diamondGarden, plantDiamond } from '../src/world/athletics/diamondGarden'
import { diamondSeats } from '../src/world/athletics/diamondSeats'

const ground=grid.elevation
// Measured between the two ends of the diagonal backstop.
const site=(u,v)=>[-202.26+.70612*u-.70809*v,379.22+.70809*u+.70612*v]
function fixture(){
  const contacts=createContacts(), seats=[], trees=[]
  const batch=new Batch({contacts,bench(x,z,y,w,d,yaw){
    const s={x,z,y,w,d,yaw}
    seats.push(s)
    contacts.box(x,z,w,d,yaw,y-.65,y+.05,s)
  }})
  diamondGarden(batch,ground)
  plantDiamond(trees,()=>{})
  return {contacts,seats,batch,trees}
}

test('four backed benches face their partners across the diagonal walk',()=>{
  const {seats,contacts}=fixture()
  expect(seats.length).toBe(4)
  for(const u of [3.55,6.25]) for(const side of [1,-1]){
    const [x,z]=site(u,2.19-side*.97)
    const s=seats.find(t=>Math.hypot(t.x-x,t.z-z)<.075)
    expect(s).toBeDefined()
    expect(Math.sin(s.yaw)).toBeCloseTo(-side*.70809,3)
    expect(Math.cos(s.yaw)).toBeCloseTo(side*.70612,3)
    expect(s.y-ground(x,z)).toBeCloseTo(.45,1)
    expect(contacts.hits(x,z,.22,s.y,s.y+1.18,s)).toBe(false)
    const [X,Z]=site(u,2.19-side*.18)
    expect(benchInReach(seats,{x:X,z:Z},ground(X,Z),1.39,
      (a,b,h)=>contacts.hits(a,b,.03,h,h+.1))).toBe(s)
    const [a,b]=site(u,2.19-side*1.24)
    expect(contacts.hits(a,b,.04,s.y+.35,s.y+.41)).toBe(true)
  }
})

test('a bicycle clears both corner plants and both rows, with no shrubs in the chairs',()=>{
  const {batch,contacts,trees}=fixture()
  diamondSeats(batch,ground)
  expect(trees).toHaveLength(2)
  for(let i=0;i<=100;i++){
    const [x,z]=site(.1*i,2.19)
    expect(fieldBarrier(x,z,0,.53)).toBe(false)
    expect(contacts.hits(x,z,.53,ground(x,z),ground(x,z)+1.9)).toBe(false)
    for(const [a,b] of trees) expect(Math.hypot(a-x,b-z)).toBeGreaterThan(1.05)
    if(i>=26 && i<=72) for(const v of [1,1.62,2.19,3.1,3.54])
      expect(fieldSprig(...site(.1*i,v),.61)).toBe(0)
  }
})

test('the simplified backrests connect to the seat and a curb bounds the triangular island',()=>{
  const {batch:b,seats}=fixture()
  const keep=new Uint8Array(b.count).fill(1)
  for(let i=0;i<b.trim.length;i+=2)keep.fill(0,b.trim[i],b.trim[i+1])
  let curb=0
  for(const {x,z,y,yaw} of seats) for(const side of [-1,1]) {
    let leg=false,head=false
    for(let i=0;i<b.count;i++){
      const X=b.p[3*i],Y=b.p[3*i+1],Z=b.p[3*i+2]
      if(Math.abs(X+203.52)<.1 && Z>382.3 && Z<387.7 && Y>ground(X,Z)+.038)curb++
      if(!keep[i])continue
      const u=(X-x)*Math.cos(yaw)-(Z-z)*Math.sin(yaw)
      const v=(X-x)*Math.sin(yaw)+(Z-z)*Math.cos(yaw)
      if(Math.abs(u-side*.77)>.04 || v>-.16 || v<-.36)continue
      if(Y<y-.036 && Y>y-.137)leg=true
      if(Y>y+.39)head=true
    }
    expect({leg,head}).toEqual({leg:true,head:true})
  }
  expect(curb).toBeGreaterThan(0)
})

test('the welcome board faces the walkway, thin slats and lettering stay local',()=>{
  const {batch:b}=fixture()
  let ink=0
  for(let n=0;n<b.count;n+=3){
    const [x,y,z,X,Y,Z,U,V,W]=b.p.subarray(n*3,n*3+9)
    const v=(z-379.22)*.70612-(x+202.26)*.70809
    if(v>.13 && v<.19 && y-ground(x,z)>1.99 && y-ground(x,z)<3.4){
      const nx=(Y-y)*(W-z)-(Z-z)*(V-y)
      const nz=(X-x)*(V-y)-(Y-y)*(U-x)
      if(nz-nx>0 && nz>0) ink++
    }
  }
  expect(ink).toBeGreaterThan(120)
  const trim=b.trim.reduce((sum,n,i)=>sum+(i%2?n:-n),0)
  expect(b.count/3).toBeLessThan(1950)
  expect((b.count-trim)/3).toBeLessThan(450)
})
