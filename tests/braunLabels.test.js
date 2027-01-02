import { expect, test, vi } from 'vitest'
import { Vector3 } from 'three'
import { grid } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { gymSide } from '../src/world/braun/braunPlaza'
import { placeBuilding } from '../src/world/kit/foundations'
import data from '../public/data/campus.json'
import { braunLabels } from '../src/world/braun/braunLabels'

const gym=structuredClone(data.buildings.find(t=>t.code==='003'))
placeBuilding(gym,grid.elevation)

test('the two Wilson wings and bus arrow share one culled sheet with the five flags',()=>{
  const words=[]
  const ctx=new Proxy({fillText:t=>words.push(t)},{get:(c,k)=>c[k]??(()=>{})})
  const canvas={getContext:()=>ctx}
  vi.stubGlobal('document',{createElement:()=>canvas})
  const meshes=[]
  const contacts=createContacts()
  const b=new Batch({contacts})
  try {
    braunLabels({add:m=>meshes.push(m)},b,grid.elevation,gym)
    expect(meshes).toHaveLength(1)
    const m=meshes[0]
    const {position:p,normal:n,uv}=m.geometry.attributes
    expect(p.count).toBe(4*(2+1+10))
    expect(canvas.width*canvas.height).toBeLessThanOrEqual(512*256)
    expect(words).toEqual(expect.arrayContaining(['660 S. Wilson Ave.','Braun','Athletic Center','Bus Parking','Excel.','Transform.']))
    expect(n.getX(0)).toBeCloseTo(-1,4)
    expect(n.getZ(4)).toBeCloseTo(-1,4)
    expect(n.getX(8)).toBeCloseTo(-1,4)
    expect(p.getZ(8)).toBeLessThan(p.getZ(9))
    for(let i=0;i<p.count;i++){
      expect(uv.getX(i)).toBeGreaterThan(0)
      expect(uv.getX(i)).toBeLessThan(1)
      expect(uv.getY(i)).toBeGreaterThan(0)
      expect(uv.getY(i)).toBeLessThan(1)
      if(i>=12) {
        expect(p.getY(i)-gym.base).toBeGreaterThan(3.25)
        expect(p.getY(i)-gym.base).toBeLessThan(4.04)
        expect(Math.abs(n.getX(i))).toBeGreaterThan(.99)
      }
    }
    m.userData.range(new Vector3(-235,0,397),true,false)
    expect(m.visible).toBe(true)
    m.userData.range(new Vector3(0,0,0),false,false)
    expect(m.visible).toBe(false)
    const blocked=(x,z,r=.22)=>contacts.hits(x,z,r,grid.elevation(x,z),grid.elevation(x,z)+1.58)
    for(const point of [[-233.38,396.19],[-232.86,395.6]]) expect(blocked(...point)).toBe(true)
    for(let z=389;z<407;z+=.1) expect(blocked(-236.13,z,.64)).toBe(false)
  } finally {
    for(const m of meshes) {
      m.geometry.dispose()
      m.material.map.dispose()
      m.material.dispose()
    }
    vi.unstubAllGlobals()
  }
})

test('the Wilson service leaves are orange under a tall dark vent between lamps',()=>{
  const parts=[]
  gymSide({shape(){},cyl(){}},gym,25,28.55,(u,y,v)=>[u,y,v],(u,y,w,h,v,d,t)=>parts.push({u,y,w,h,t}))
  expect(parts.filter(p=>p.t==='#ce5625'&&p.w>.9&&p.h>2)).toHaveLength(2)
  expect(parts.some(p=>p.y>3.1&&p.h>1.2&&p.w>1.9)).toBe(true)
})
