import { test, expect } from 'vitest'
import { northHolliston } from '../src/world/north/northHolliston'
import { createContacts } from '../src/gameplay/contacts'
import { flightBlocked } from '../src/gameplay/navigation'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'

const base=4, glass='#27343b', ivory='#faf8f0', shutter='#304639'

// Record one Steele wall in the same local frame as structure() in build.js.
function record(i,[x,z],[X,Z]){
  const L=Math.hypot(X-x,Z-z), a=(X-x)/L, c=(Z-z)/L
  const pos=(u,v,s)=>[x+u*a-c*s,base+v,z+u*c+a*s]
  const along=([px,,pz])=>(px-x)*a+(pz-z)*c
  const panels=[], solids=[], treads=[], quads=[], posts=[]
  let fine=false
  const b={
    contacts:{box:(...v)=>posts.push(v)},
    fine:draw=>{fine=true;draw();fine=false},
    box:(...v)=>solids.push(v),
    tread:(...v)=>treads.push(v),
    quad:(...v)=>quads.push({points:v.slice(0,4),color:v[4],fine}),
  }
  const box=(u,v,w,H,s,D,color)=>panels.push({u,v,w,H,s,D,color})
  northHolliston(b,{code:'094',h:6.4,base},i,L,()=>{},box,pos,()=>base)
  return {L,pos,along,panels,solids,treads,quads,posts}
}
const front=()=>record(13,[195.11,-215.36],[195.09,-231.06])
const wing=()=>record(9,[197.9,-210.8],[197.88,-214.7])
const sashes=(panels,low)=>panels
  .filter(p=>p.color===glass && p.w>1 && (p.v<3)===low).map(p=>p.u)

test('Steele has four bays above three sashes and a north-offset door',()=>{
  const {L,panels}=front(), bays=[.5,1.5,2.5,3.5].map(j=>j*L/4)
  const upper=sashes(panels,false), lower=sashes(panels,true)
  expect(upper).toHaveLength(4)
  upper.forEach((u,j)=>expect(u).toBeCloseTo(bays[j]))
  expect(lower).toHaveLength(3)
  ;[bays[0],bays[1],bays[3]].forEach((u,j)=>expect(lower[j]).toBeCloseTo(u))
  const door=panels.filter(p=>p.color==='#293b35')
  expect(door).toHaveLength(1)
  expect(door[0].u).toBeCloseTo(bays[2])
})

test('the west front keeps its five bays',()=>{
  const {panels}=record(1,[181.7,-231.04],[181.72,-215.27])
  expect(sashes(panels,false)).toHaveLength(5)
  expect(sashes(panels,true)).toHaveLength(5)
})

test('the porch and three red steps climb to the door in the third bay',()=>{
  const {panels,pos,treads}=front()
  const door=panels.find(p=>p.color==='#293b35'), z=pos(door.u,0,0)[2]
  expect(z).toBeCloseTo(-225.17,2)
  expect(treads).toHaveLength(4)
  const steps=stepIndex()
  for(const tread of treads){
    expect(tread[2]).toBeCloseTo(z)
    steps.add(...tread)
  }
  for(const offset of [-1,0,1]){
    let previous
    for(let x=198.5;x>195.4;x-=.05){
      const y=steps.height(x,z+offset,base-.48)
      if(previous!==undefined)expect(Math.abs(y-previous)).toBeLessThan(.23)
      previous=y
    }
    expect(previous).toBeCloseTo(base)
  }
})

test('the wing has one centered round-headed sash with a radial fanlight',()=>{
  const {L,along,panels,solids,quads}=wing()
  expect(sashes(panels,true)).toHaveLength(1)
  const frame=panels.find(p=>p.color===ivory && Math.abs(p.w-1.27)<1e-6 && p.H>1)
  expect(frame.u).toBeCloseTo(L/2)
  expect(frame.v-frame.H/2).toBeCloseTo(.42)

  const extent=color=>{
    const points=quads.filter(q=>q.color===color).flatMap(q=>q.points)
    const u=points.map(along), y=points.map(p=>p[1]-base)
    return {left:Math.min(...u),right:Math.max(...u),bottom:Math.min(...y),top:Math.max(...y)}
  }
  const head=extent(ivory), fan=extent(glass), leaves=extent(shutter)
  for(const {left,right} of [head,fan,leaves])expect((left+right)/2).toBeCloseTo(L/2)
  expect(head.right-head.left).toBeCloseTo(1.27)
  expect(head.top).toBeCloseTo(.42+2.6)
  expect(head.bottom).toBeCloseTo(frame.v+frame.H/2)
  expect(fan.top).toBeLessThan(head.top)
  expect(leaves.top).toBeCloseTo(head.top)
  expect(leaves.left).toBeGreaterThan(0)
  expect(leaves.right).toBeLessThan(L)

  // The bars share a hub at the middle of the spring line.
  const bars=solids.filter(s=>s[6]===ivory)
  expect(bars).toHaveLength(3)
  bars.forEach((s,j)=>expect(s[8]).toBeCloseTo((j+1)*Math.PI/4))
  for(const [x,y,z,w,,,,,q] of bars){
    expect(along([x,y,z])-w/2*Math.cos(q)).toBeCloseTo(L/2)
    expect(y-base-w/2*Math.sin(q)).toBeCloseTo(head.bottom)
  }
  expect(quads.length).toBeLessThan(32)
})

test('all three red risers clear the real pavement across the entry',()=>{
  const {treads}=front(), g=grid.elevation, datum=g(195,-221)+.48
  for(const [x,y,z,w,h] of treads)for(const side of [-1.5,0,1.5]){
    const at=x+w/2-.02
    const local=y+datum-base
    expect(local-h/2).toBeLessThan(g(at,z+side))
    const exposed=local+h/2-g(at,z+side)
    expect(exposed).toBeGreaterThan(.11)
    if(x>197.8)expect(exposed).toBeLessThan(.21)
  }
})

test('the open lattice piers flank a clear route through the porch',()=>{
  const {posts:volumes,quads}=front(), posts=volumes.filter(v=>v[5]<=base)
  expect(posts).toHaveLength(2)
  for(const [x,z,w,d,angle,bottom,top] of posts){
    expect(x).toBeCloseTo(196.83,1)
    expect(Math.abs(z+225.17)).toBeCloseTo(1.36,1)
    expect(w).toBeGreaterThan(.3)
    expect(d).toBeGreaterThan(.35)
    expect(angle).toBe(0)
    expect(bottom).toBeLessThanOrEqual(base)
    expect(top).toBeGreaterThan(base+2.7)
    const strips=quads.filter(q=>q.fine && q.points.every(([a,,c])=>
      Math.abs(a-x-w/2)<.02 && Math.abs(c-z)<d/2+.01))
    expect(strips.length).toBeGreaterThanOrEqual(20)
    expect(strips.length).toBeLessThan(55)
  }
})

test('permanent upright faces survive trimming the lattice strips',()=>{
  const {quads,posts}=front()
  for(const [x,z,w,d,,bottom] of posts){
    if(bottom>base)continue
    const faces=quads.filter(q=>!q.fine&&q.points.every(([a,,c])=>
      Math.abs(a-x-w/2)<.02 && Math.abs(c-z)<=d/2+.01))
    for(const sign of [-1,1]){
      const at=z+sign*.18
      expect(faces.some(q=>{
        const cz=q.points.map(p=>p[2]), y=q.points.map(p=>p[1])
        return Math.min(...cz)<at && Math.max(...cz)>at && Math.max(...y)-Math.min(...y)>2.6
      })).toBe(true)
    }
  }
})

test('the porch protects its soffit and ridge while leaving the doorway open',()=>{
  const contacts=createContacts()
  for(const args of front().posts)contacts.box(...args)
  const g=Object.assign(()=>base,{contacts})
  const hits=v=>flightBlocked(()=>false,()=>false,g,197,-225.17,base+v)
  expect(hits(3.1)).toBe(true)
  expect(hits(4.66)).toBe(true)
  expect(hits(4.95)).toBe(false)
  expect(contacts.hits(197,-225.17,.36,base,base+2.1)).toBe(false)
})
