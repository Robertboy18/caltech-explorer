import { expect, test } from 'vitest'
import { fieldPanels } from '../scripts/field-panels.mjs'
import { diamondRails, fieldBarrier } from '../src/world/athletics/fields'
import { grid } from './terrainFixture'

test('the actual narrow planter ring keeps an open turning apron outside its diagonal',()=>{
  const ring=[[-190.12,393.76],[-190.11,397.83],[-189.22,399.25],[-187.22,398.18]]
  const p=fieldPanels([{x:-188.67,z:396.505,ring,bottom:-4.1,top:-3.4}],()=>-4)
  expect(hits(p,-189.21,396.4,-3.6)).toBe(true)
  expect(hits(p,-187.77,395.4,-3.6)).toBe(false)
  expect(hits(p,-189.21,396.4,-3.1)).toBe(false)
})

const hits=(panels,x,z,y)=>panels.some(([l,r,t,b,lo,hi])=>x>=l&&x<=r&&z>=t&&z<=b&&y>=lo&&y<=hi)

test('the offline backstop export seals every rounded centimetre along each sloping run',()=>{
  const ground=grid.elevation
  const panels=fieldPanels([],ground)
  expect(panels.length).toBeLessThan(110)
  for(const [x,z,X,Z,h] of diamondRails){
    const n=Math.ceil(Math.hypot(X-x,Z-z)*100)
    for(let i=0;i<=n;i++){
      const u=x+(X-x)*i/n,v=z+(Z-z)*i/n
      const y=ground(u,v)+h
      for(const dx of [-.01,.01])for(const dz of [-.01,.01]){
        if(!hits(panels,u+dx,v+dz,y-.228))throw Error('Gap at '+[u,v,y])
        if(hits(panels,u+dx,v+dz,y+.17)&&i>46&&i<n-46)
          throw Error('Overshoot at '+[u,v,y])
      }
    }
  }
  for(const [l,r,t,b,lo,hi] of panels)for(const x of [l,r])for(const z of [t,b]){
    expect(hi-lo).toBeGreaterThan(2.36)
    expect(fieldBarrier(x,z,hi-ground(x,z)-.005,.214),[x,z,hi].join()).toBe(true)
  }
})

test('a rotated bench yields a bounded run of flight contacts without blocking the aisle',()=>{
  const shape={x:-200.5,z:383.5,w:.83,d:.245,c:Math.SQRT1_2,s:-Math.SQRT1_2,bottom:-4.23,top:-3.29}
  const panels=fieldPanels([shape,shape,{...shape,x:20}],()=>-4)
  const single=fieldPanels([shape],()=>-4)
  expect(panels).toEqual(single)
  for(let i=-.83;i<=.83;i+=.042) {
    const x=shape.x+shape.c*i,z=shape.z-shape.s*i
    for(const off of [0,.18,-.18,.67,-.67]) {
      expect(hits(panels,x+off*shape.s,z+off*shape.c,-3.38)).toBe(Math.abs(off)<.26)
    }
  }
  for(const [l,r,t,b,lo,hi] of panels.filter(p=>p[5]===shape.top)){
    expect(hi).toBeGreaterThan(lo)
    for(const x of [l,r])for(const z of [t,b]){
      const dx=x-shape.x,dz=z-shape.z
      const a=Math.abs(dx*shape.c-dz*shape.s)-shape.w
      const c=Math.abs(dx*shape.s+dz*shape.c)-shape.d
      expect(Math.hypot(Math.max(a,0),Math.max(c,0))).toBeLessThan(.207)
    }
  }
})
