import { test, expect } from 'vitest'
import { Color } from 'three'
import { grid } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach } from '../src/gameplay/benchReach'
import { fieldBarrier } from '../src/world/athletics/fields'
import { fieldSprig } from '../src/world/athletics/fieldGarden'
import { diamondGarden, plantDiamond } from '../src/world/athletics/diamondGarden'
import { diamondSeats } from '../src/world/athletics/diamondSeats'
import { banner } from '../src/world/athletics/welcomeBanner'
import { diamondBeds, diamondCobbles, diamondGravel } from '../src/world/athletics/diamondBeds'
import { inside } from '../src/engine/polygons'
import data from '../public/data/campus.json'

const ground=grid.elevation
// Measured between the two ends of the diagonal backstop.
const site=(u,v)=>[-202.26+.70612*u-.70809*v,379.22+.70809*u+.70612*v]
const local=(x,z)=>[
  .70612*(x+202.26)+.70809*(z-379.22),
  -.70809*(x+202.26)+.70612*(z-379.22),
]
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
    if(v>.13 && v<.19 && y-ground(x,z)>2.35 && y-ground(x,z)<3.85){
      const nx=(Y-y)*(W-z)-(Z-z)*(V-y)
      const nz=(X-x)*(V-y)-(Y-y)*(U-x)
      if(nz-nx>0 && nz>0) ink++
    }
  }
  expect(ink).toBeGreaterThan(120)
  const trim=b.trim.reduce((sum,n,i)=>sum+(i%2?n:-n),0)
  // The two beaver marks are close-range detail.
  expect(b.count/3).toBeLessThan(2500)
  expect((b.count-trim)/3).toBeLessThan(450)
})

// Banner coordinates of every vertex carrying one authored colour.
function painted(b,color){
  const want=new Color(color), base=ground(...site(5.05,0)), found=[]
  for(let i=0;i<b.count;i++){
    const [x,y,z]=b.p.subarray(3*i,3*i+3)
    const [r,g,blue]=b.c.subarray(3*i,3*i+3)
    if(Math.hypot(r-want.r,g-want.g,blue-want.b)>1e-4) continue
    const [u,v]=local(x,z)
    if(v>0 && v<.25) found.push([u,y-base])
  }
  return found
}
const span=(points,k)=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))]

test('the banner is crimson, lettered in white, with a beaver mark at each end',()=>{
  const {batch:b}=fixture()
  const cloth=painted(b,'#b02a3e')
  const [left,right]=span(cloth,0), [bottom,top]=span(cloth,1)
  expect(left).toBeCloseTo(banner.left,2)
  expect(right).toBeCloseTo(banner.right,2)
  expect(bottom).toBeCloseTo(banner.bottom,2)
  expect(top).toBeCloseTo(banner.top,2)
  const words=painted(b,'#fff5df')
  expect(words.length).toBeGreaterThan(100)
  for(const [u,y] of words){
    expect(u).toBeGreaterThan(banner.left)
    expect(u).toBeLessThan(banner.right)
    expect(y).toBeLessThan(banner.top)
  }
  // The eyes and teeth of the mark.
  const chalk=painted(b,'#f8ecdc')
  expect(chalk.filter(([u])=>u<banner.left+1.1).length).toBeGreaterThan(30)
  expect(chalk.filter(([u])=>u>banner.right-1.1).length).toBeGreaterThan(30)
  expect(chalk.filter(([u])=>u>=banner.left+1.1 && u<=banner.right-1.1)).toHaveLength(0)
})

test('neither surveyed cypress stands in front of the banner from the garden',()=>{
  const {trees}=fixture()
  // Crowns are about .3 m in radius. Eyes range over the garden side,
  // up to the viewpoint of the walk frame at 2952 s.
  for(const [x,z] of trees){
    const [u,v]=local(x,z)
    for(const [eu,ev] of [[2.5,5],[4,4],[5,7],[7.5,5],[8.7,7.1]]) for(const edge of [-.3,.3]){
      const seen=eu+(u+edge-eu)*(ev-.13)/(ev-v)
      expect(seen<banner.left || seen>banner.right,[u,eu,ev].join()).toBe(true)
    }
  }
})

test('the three planting beds are pale river cobbles, clear of the paving',()=>{
  for(const ring of diamondBeds)
    expect(data.surfaces.some(([kind,p])=>kind==='Planting beds' &&
      JSON.stringify(p)===JSON.stringify(ring))).toBe(true)
  const fills=[]
  let path=[]
  const ctx={
    beginPath(){path=[]},
    moveTo(x,z){path.push([x,z])},
    lineTo(x,z){path.push([x,z])},
    closePath(){},
    fill(){fills.push([this.fillStyle,path])},
  }
  diamondGravel(ctx,false)
  for(const ring of diamondBeds){
    const [color]=fills.find(([,p])=>JSON.stringify(p)===JSON.stringify(ring))
    const {s,l}=new Color(color).getHSL({},'srgb')
    expect(l).toBeGreaterThan(.6)
    expect(s).toBeLessThan(.2)
    // The terrain shader grows grass back along the edges of anything
    // greener than it is blue.
    const linear=new Color(color)
    expect(linear.b).toBeGreaterThanOrEqual(linear.g)
  }
  // The walk goes back over the gravel.
  expect(fills.at(-1)[0]).toBe('#e1d1bb')
  const stones=diamondCobbles(ground)
  expect(stones.length).toBeGreaterThan(150)
  for(const ring of diamondBeds)
    expect(stones.some(([x,,z])=>inside(ring,x,z))).toBe(true)
  for(const [x,y,z] of stones){
    expect(diamondBeds.some(ring=>inside(ring,x,z))).toBe(true)
    const [u,v]=local(x,z)
    expect(u>2.38 && u<7.44 && v>.72 && v<3.7).toBe(false)
    expect(x>-205.6 && x<-202.26 && z>369.82 && z<379.32).toBe(false)
    expect(Math.abs(y-ground(x,z))).toBeLessThan(.02)
  }
})
