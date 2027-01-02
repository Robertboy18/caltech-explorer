import { test, expect } from 'vitest'
import { churchBarrier, noyes } from '../src/world/chemistry/chemistry'
import { stepIndex } from '../src/gameplay/stairs'

test('Church rack walls flank a clear central approach',()=>{
  for(const pad of [.22,.52]){
    for(let z=4;z<=8;z+=.25)expect(churchBarrier(-175.58,z,pad)).toBe(false)
    for(const x of [-180,-171])expect(churchBarrier(x,4.5,pad)).toBe(true)
  }
})

test('Noyes has four walkable risers and a continuous landing between rails',()=>{
  const steps=stepIndex()
  const b={steps,box(){},tread:steps.add}
  noyes(b,{h:11.55,base:4},2,2.44,()=>{},()=>{},null,()=>4)
  for(const x of [-148.25,-146.55]){
    for(let j=0;j<4;j++){
      const z=-40.6-.4*j
      expect(steps.height(x,z,4)).toBeCloseTo(4+.17*(j+1))
      expect(steps.blocked(x,z,.22)).toBe(false)
    }
    for(let z=-42;z>=-47;z-=.1) expect(steps.height(x,z,4)).toBeCloseTo(4.68)
  }
})

test('Beckman south stairs and west ramp reach the same loading dock',async()=>{
  const {instituteEnd}=await import('../src/world/beckman/institute')
  const steps=stepIndex()
  const b={steps,box(){},tread:steps.add}
  instituteEnd(b,{h:15.4,base:4.45},false,51.2,()=>{},()=>{},
    (u,v,d)=>[u-156.6,v+4.45,-131+d],()=>4)
  for(const x of [-147.7,-114.3]){
    for(let j=0;j<9;j++){
      const z=-125.96-(j+.5)*2.94/9
      expect(steps.height(x,z,4)).toBeCloseTo(4+.17*(j+1))
      expect(steps.blocked(x,z,.22)).toBe(false)
    }
    expect(steps.height(x,-130,4)).toBeCloseTo(5.53)
  }
  expect(steps.height(-152.65,-130,4)).toBeCloseTo(4.765,1)
})

test('Church uses a pale glass band, aluminum push bars and flat lattice strips',async ()=>{
  const {churchFront}=await import('../src/world/chemistry/chemistry')
  const panels=[], boxes=[], diagonals=[]
  const b={quad:(...a)=>diagonals.push(a),box:(...a)=>boxes.push(a)}
  churchFront(b,{h:13},0,15.24,(...a)=>panels.push(a),b.box,(...a)=>a)
  expect(panels.some(([x,y,w,h])=> x>5 && y>2.5 && w===4 && h>0.8)).toBe(true)
  expect(boxes.filter(([,y,w,h])=>y===1 && w>0.8 && h<0.1)).toHaveLength(4)
  expect(diagonals).toHaveLength(100)
  for(const [a,b,c,d] of diagonals) {
    const cross=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
    expect(cross).toBeGreaterThan(0)
    expect(c[2]).toBeGreaterThan(0.08)
  }
})
