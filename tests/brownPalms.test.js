import { test, expect } from 'vitest'
import { Object3D, Vector3 } from 'three'
import { createContacts } from '../src/contacts'
import { plantBrownFront } from '../src/fieldGarden'
import { grid } from './terrainFixture'
import { leaningTrunk, palmShaft } from '../src/grove'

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
