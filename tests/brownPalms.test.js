import { test, expect } from 'vitest'
import { Object3D, Vector3 } from 'three'
import { createContacts } from '../src/gameplay/contacts'
import { plantBrownFront, fieldVerge, fieldSprig } from '../src/world/athletics/fieldGarden'
import { Batch } from '../src/engine/build'
import { grid } from './terrainFixture'
import { leaningTrunk, palmShaft } from '../src/world/grounds/grove'

test('four palms on the barrel front track the lower lasers and high crowns',()=>{
  const shade=[], trees=[]
  plantBrownFront(trees,(...a)=>shade.push(a))
  const bounds = [
    [-62.07,416.03,5, -64.4,417.56,24.17],
    [-55.13,415.44,7, -55.01,416.2,25.01],
    [-42.84,414.95,5, -44.27,414.85,24.02],
    [-39.67,416.58,9, -38.74,416.30,25.65],
  ]
  expect(trees.length).toBe(4)
  expect(shade.map(a=>a.slice(0,2))).toEqual(trees.map(a=>a.slice(0,2)))
  for(const [i,[x,z,type,h,lean,pitch,forked,spread]] of trees.entries()){
    const [a,c,y,u,v,peak]=bounds[i]
    const base=grid.elevation(x,z)-.12
    expect(type).toBe(1)
    expect(forked).toBe(false)
    expect(spread).toBeGreaterThan(.29)
    const stem=new Object3D()
    stem.position.set(x,base,z)
    stem.rotation.set(pitch,1.111,lean,'ZXY')
    stem.scale.set(h*spread,h,h*spread)
    stem.updateMatrix()
    const center=new Vector3(0,(y-base)/h,0).applyMatrix4(stem.matrix)
    const top=new Vector3(0,1,0).applyMatrix4(stem.matrix)
    expect(Math.hypot(center.x-a,center.z-c),i+' lower').toBeLessThan(.46)
    expect(Math.hypot(top.x-u,top.z-v),i+' crown').toBeLessThan(1.04)
    expect(Math.abs(h*1.135-peak)).toBeLessThan(.64)
    expect(palmShaft.at(-1)[1][1]).toBe(1)
    const contacts=createContacts()
    leaningTrunk(contacts,stem,palmShaft)
    expect(contacts.hits(x,z,.22,base,base+1.8)).toBe(true)
    expect(contacts.hits(top.x,top.z,.22,top.y-.24,top.y)).toBe(true)
    for(let j=0;j<=36;j++) {
      const t=j/36
      const p = new Vector3(0,t,0).applyMatrix4(stem.matrix)
      expect(contacts.hits(p.x,p.z,.05,p.y-.03,p.y+.03)).toBe(true)
    }
    for(let x=-65;x< -38;x+=.23)
      expect(contacts.hits(x,413.31,.45,-4.31,-1.73)).toBe(false)
  }
})

test('trimmed crowns and a low flower border leave room along Brown’s walk',()=>{
  const g=grid.elevation, contacts=createContacts(), shrubs=[]
  const b=new Batch({contacts,shrubs},[])
  fieldVerge(b,g)
  const leaves=[]
  for(let j=0;j<b.trim.length;j+=2) for(let i=b.trim[j];i<b.trim[j+1];i++) {
    const [x,y,z]=b.p.subarray(i*3,i*3+3)
    if(x> -64.8&&x< -40&&z>413.4&&z<414.96) leaves.push([x,z,y-g(x,z)])
  }
  expect(leaves.length).toBeGreaterThan(900)
  expect(leaves.length).toBeLessThan(5200)
  for(const [,z,h] of leaves) {
    expect(z).toBeGreaterThan(413.73)
    expect(h).toBeLessThan(.59)
  }
  const crowns=shrubs.filter(([x,y,z])=>x> -64.8&&x< -40&&z>413.75&&z<418.4&&y-g(x,z)>.3)
  expect(crowns.length).toBe(14)
  // A distant stem still reaches every persistent crown. Ignore the
  // leaves and buds that are culled when leaving the close range.
  const clipped=new Set()
  for(let j=0;j<b.trim.length;j+=2) for(let i=b.trim[j];i<b.trim[j+1];i++) clipped.add(i)
  const roots=[]
  for(let i=0;i<b.count;i++) {
    const x=b.p[i*3], y=b.p[i*3+1], z=b.p[i*3+2]
    if(x< -64.8||x> -40||z<415.85||z>417.2||y-g(x,z)>.25||clipped.has(i)) continue
    roots.push([x,z])
  }
  for (const [x,,z] of crowns)
    expect(roots.filter(([u,v])=>Math.hypot(u-x,v-z)<.1),[x,z].join()).toHaveLength(18)
  for(const [x,z] of [[-49,416.7],[-46.4,416.8],[-52.6,416.42],[-58.9,416.93]]) {
    expect(contacts.hits(x,z,.22,g(x,z),g(x,z)+1.4)).toBe(true)
    expect(contacts.hits(x,z,.22,g(x,z)+2.4,g(x,z)+3)).toBe(false)
    expect(fieldSprig(x,z,1.59)).toBeLessThan(.55)
  }
  for(let x=-69;x<=-40;x+=.13) for(let z=411.65;z<=413.27;z+=.12)
    expect(contacts.hits(x,z,.45,-4.3,-1.6),[x,z].join()).toBe(false)
  for(const [x,,z,,w] of crowns) {
    expect(z-.5*w).toBeGreaterThan(413.73)
    expect(z+.5*w).toBeLessThan(418.36)
  }
})
