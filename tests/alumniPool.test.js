import { expect, test, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { gymPlaza } from '../src/world/braun/braunPlaza'
import { createContacts } from '../src/gameplay/contacts'
import { aquatics, deckBarrier, fence } from '../src/world/athletics/aquatics'
import { railPanels } from '../src/world/athletics/poolRail'
import { grid } from './terrainFixture'

const ground = grid.elevation
function poolScene(check) {
  const objects=[], signs=[]
  const b=new Batch({contacts:createContacts(), shrubs:[]},[])
  const ctx = new Proxy({}, { get: (o,k)=>o[k] ?? (()=>{}) })
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  try {
    aquatics({add:m=>objects.push(m)},b,ground,(...s)=>signs.push(s))
    check(b, objects, signs)
  } finally {
    for(const {material,geometry} of objects) {
      geometry.dispose()
      material.map?.dispose()
      material.dispose()
    }
    vi.unstubAllGlobals()
  }
}

test('the 25 yard courses meet the rail south of the Facilities walk',()=>{
  const gates=fence.filter(([x,z,,,kind])=>kind==='gate'&&z<420)
  expect(gates).toHaveLength(2)
  for(const [x,z,X,Z] of gates) {
    expect((z+Z)/2).toBeCloseTo(415.04,1)
    const mid=(x+X)/2
    expect(deckBarrier(mid,414,.56,.25)).toBe(false)
    expect(deckBarrier(mid,415.05,2.55,.23)).toBe(true)
    expect(deckBarrier(mid,415.05,3.22,.23)).toBe(false)
  }
  for(let x=-171.5;x< -114.46;x+=.067) {
    expect(deckBarrier(x,415.01,2.45)).toBe(true)
    expect(deckBarrier(x,412.63,0,1.02)).toBe(false)
    expect(deckBarrier(x,413.48,0,.44)).toBe(false)
  }
  // At the level of a cap the visitor's shoulder can reach the
  // pier even when their centre line clears the adjacent spear tips.
  expect(deckBarrier(-163.64,415.04,2.96,.28)).toBe(true)
  expect(deckBarrier(-163.64,415.04,2.96,.05)).toBe(false)
  expect(deckBarrier(-163.49,414.52,2.96,.28)).toBe(false)
  expect(deckBarrier(-163.98,415.04,2.96,0)).toBe(true)
  expect(deckBarrier(-166,415.04,.5,0)).toBe(true)
  expect(deckBarrier(-166,414.75,.5,0)).toBe(false)
})

test('measured cap clusters carry iron pickets over the low rendered plinth',()=>{
  poolScene(b=>{
    const piers=[-168.48,-163.98,-159.51,-155.06,-150.68,-146.1,-141.79,-137.34,-132.86,-128.4,-124.12,-119.62]
    const caps=[], posts=[]
    for(let i=0;i<b.count;i++) {
      const z=b.p[3*i+2],x=b.p[i*3],h=b.p[3*i+1]+3.94
      if(z<414.72||z>415.36||x< -172||x> -116) continue
      if(h>2.94&&h<3.2) caps.push(x)
      if(h>2.54&&h<2.92) posts.push(x)
    }
    for (const x of piers) {
      expect(caps.some(u=>Math.abs(x-u)<.49),String(x)).toBe(true)
      expect(deckBarrier(x,415,2.96)).toBe(true)
    }
    expect(new Set(posts).size).toBeGreaterThan(310)
  })
})

test('the flat net across North Field needs only one transparent pass',()=>{
  poolScene((b,meshes)=>{
    const net=meshes.find(m=>m.position.z===395)
    expect(net.material.transparent).toBe(true)
    expect(net.material.forceSinglePass).toBe(true)
    expect(net.material.depthWrite).toBe(false)
  })
})

test('no name plate floats in the open strip ahead of the rail',()=>{
  poolScene((b,meshes,signs)=>{
    const north=signs.filter(([,z,,,,,bg])=>bg&&z<420)
    expect(north).toHaveLength(1)
    const [x,z,,w,text,yaw]=north[0]
    expect(text).toContain('ALUMNI')
    expect(yaw).toBe(Math.PI)
    expect(x-w/2).toBeGreaterThan(-168.20)
    expect(x+w/2).toBeLessThan(-164.32)
    expect(z+.07).toBeCloseTo(415.04-.015,4)
  })
})

test('the full width of both end piers survives the flight survey',()=>{
  const panels=[]
  railPanels((...p)=>panels.push(p))
  for(const x of [-175.13,-114.25]) for(const h of [.62,2.93]) {
    expect(deckBarrier(x,415.04,h,.05)).toBe(true)
    const y=-3.94+h
    expect(panels.some(([u,z,w,d,lo,hi])=>Math.abs(x-u)<w/2 && Math.abs(415.04-z)<d/2 &&
      lo<y && hi>y)).toBe(true)
  }
})

const flagPoles=[-113.42,-121.93,-135.21,-148.42,-161.58]

test('the disk lamps carry a flag above the edge of the pool walk',()=>{
  poolScene(b=>{
    for (const x of flagPoles) {
      const y=ground(x,414.22)
      const hits=(z,lo,hi)=>b.contacts.hits(x,z,.17,y+lo,y+hi)
      expect(hits(414.22,.12,1.96),String(x)).toBe(true)
      expect(hits(414.22,3.29,3.35)).toBe(true)
      expect(hits(414.22,3.67,4.43)).toBe(false)
      expect(hits(413.74,0,1.96)).toBe(false)
      expect(hits(413.74,2.41,2.57)).toBe(true)
    }
    for(let x=-168;x< -109;x+=.08) {
      const y=ground(x,412.47)
      expect(b.contacts.hits(x,412.47,.55,y,y+2.05)).toBe(false)
    }
  })
})

test('five east and west banner faces share the corresponding court crops',()=>{
  poolScene(b=>{
    const drawn=[]
    try {
      gymPlaza({add:m=>drawn.push(m)},b,ground,ground(-185,407)-.057)
      expect(drawn).toHaveLength(1)
      const m=drawn[0], {position:p,normal:n,uv}=m.geometry.attributes
      expect(m.material.map.image).toMatchObject({width:1536,height:256})
      for(const [i,x] of flagPoles.entries()) {
        const face=[], back=[]
        for(let j=0;j<p.count;j++) if(Math.abs(p.getX(j)-x)<.08) {
          expect(p.getZ(j)).toBeGreaterThan(413.23)
          expect(p.getZ(j)).toBeLessThan(414.21)
          const top=uv.getX(j)*1536-728-157*i
          expect(top).toBeGreaterThan(-.001)
          expect(top).toBeLessThan(134.001)
          if(n.getX(j)>.99) face.push(j)
          if(n.getX(j)<-.99) back.push(j)
        }
        for(const side of [face,back]) {
          expect(side).toHaveLength(4)
          const [a,c,d]=side
          expect(uv.getY(a)).toBeLessThan(uv.getY(c))
          expect(uv.getX(a)).toBeGreaterThan(uv.getX(d))
          expect((p.getZ(a)-p.getZ(c))*n.getX(a)).toBeGreaterThan(.64)
        }
      }
    } finally {
      for (const {geometry,material} of drawn) {
        geometry.dispose()
        material.map.dispose()
        material.dispose()
      }
    }
  })
})

test('both banner rails sit proud of the cloth without covering the letters',()=>{
  poolScene(b=>{
    for(const x of flagPoles) {
      const y=ground(x,414.22)
      for (const edge of [2.072,3.009]) {
        const corners=[]
        for(let i=0;i<b.count;i++) {
          const u=Math.abs(b.p[3*i]-x)
          if(u<.04&&Math.abs(b.p[3*i+1]-y-edge)<.012&&b.p[3*i+2]<413.46&&b.p[3*i+2]>413.27)
            corners.push(u)
        }
        expect(corners.length).toBeGreaterThan(0)
        expect(Math.max(...corners)).toBeGreaterThan(.018)
        expect(Math.max(...corners)).toBeLessThan(.023)
      }
    }
  })
})

test('the green border wraps the pipe and turns back for both pool gates',()=>{
  poolScene(b=>{
    const g=(x,z)=>ground(x,z)
    for(const [x,z,h] of [[-146.41,414.63,.52],[-131.3,414.25,.87],[-124.62,414.28,.76],[-167.42,414.21,1.13]]) {
      const y=g(x,z)
      expect(b.contacts.hits(x,z,.112,y+h-.08,y+h),String(x)).toBe(true)
      expect(b.contacts.hits(x,z,.112,y+1.85,y+2.2)).toBe(false)
    }
    const leaves=[]
    for(let j=0;j<b.count;j++) {
      const [x,y,z]=b.p.subarray(j*3,j*3+3)
      if (b.c[j*3+1]<b.c[j*3]*1.24 || b.c[j*3+1]<b.c[j*3+2]*1.31 ||
          x< -168.8 || x> -109.35 || z<413.68 || z>414.89) continue
      leaves.push([x,z,y-g(x,z)])
    }
    const low=leaves.filter(([x])=>x< -135&&x> -159)
    const tall=leaves.filter(([x])=>x> -113.22&&x< -109.88)
    for(const [x,w] of [[-131.3,1.08],[-124.62,.664]])
      expect(leaves.filter(([u,z])=>Math.abs(x-u)<w/2+.014&&Math.abs(z-414.29)<.323)).toEqual([])
    expect(low.length).toBeGreaterThan(770)
    expect(low.length).toBeLessThan(4600)
    expect(Math.max(...low.map(p=>p[2]))).toBeLessThan(.83)
    expect(tall.length).toBeGreaterThan(220)
    expect(Math.max(...tall.map(p=>p[2]))).toBeGreaterThan(1.51)
    for(const x of [-170.7,-117.04])for(const offset of [-.4,0,.4]){
      const y=g(x,414.51)
      expect(b.contacts.hits(x+offset,414.51,.24,y,y+1.86)).toBe(false)
      expect(leaves.find(([u])=>Math.abs(u-x)<.78)).toBeUndefined()
    }
  })
})
