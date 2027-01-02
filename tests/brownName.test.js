import { expect, test } from 'vitest'
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { Batch, structure } from '../src/engine/build'
import { placeBuilding } from '../src/world/kit/foundations'
import { createContacts } from '../src/gameplay/contacts'
import { grid } from './terrainFixture'

const gym = structuredClone(data.buildings.find(o => o.code === '001'))
placeBuilding(gym,grid.elevation)
const contacts = createContacts()
const b = new Batch({contacts}, [])
structure(b, gym, grid.elevation, new Batch(), new Scene())
const mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial({side:DoubleSide}))
mesh.geometry.setAttribute('position', new BufferAttribute(b.p.subarray(0,b.count*3),3))

function front(x,h) {
  const ray = new Raycaster(new Vector3(x, gym.base+h, 414), new Vector3(0,0,1))
  return ray.intersectObject(mesh)[0]?.point.z
}

test('two metal lines replace the dark bays facing the Alumni Pool walk',()=>{
  const seen=[[],[]]
  const panes=[]
  let returns=0
  for (let i=0;i<b.count;i++) {
    const x=b.p[i*3], y=b.p[i*3+1]-gym.base, z=b.p[i*3+2]
    if(x< -113.82||x> -109.6||z>415.13||z<414.94||y<1.1||y>2.67)continue
    if (b.panes[i]) panes.push(i)
    if(i%3===0&&x< -110.4&&x> -113.44&&y>1.6&&y<2.24) {
      const depth=[z,b.p[i*3+5],b.p[i*3+8]]
      if (Math.min(...depth)<415.08&&Math.max(...depth)>415.1) returns++
    }
    if(z<415.08) {
      if(y>1.91 && y<2.23) seen[0].push(x)
      if(y>1.48 && y<1.87) seen[1].push(x)
    }
  }
  expect(panes).toHaveLength(0)
  expect(returns).toBeGreaterThan(160)
  for (const row of seen) {
    expect(row.length).toBeGreaterThan(95)
    expect(Math.max(...row)-Math.min(...row)).toBeGreaterThan(1.81)
  }
  for(const x of [-111.58,-112.2,-111.31])
    expect(front(x,1.24)).toBeCloseTo(415.1,1)
})

test('a red ribbed panel sits at the back of the last bay without covering its light',()=>{
  const shutter=[]
  for (let i=0;i<b.count;i++) {
    const j=i*3
    if (b.p[j]>-109.04&&b.p[j]<-107.12&&b.p[j+2]>416.12&&b.p[j+2]<416.26&&
        b.p[j+1]<gym.base+1.601&&b.c[j]>2*b.c[j+1]) shutter.push(b.p[j+2])
  }
  expect(Math.max(...shutter)).toBeGreaterThan(416.24)
  expect(Math.max(...shutter)).toBeLessThan(416.245)
  for(const h of [.3,.91,1.41]){
    const ray=new Raycaster(new Vector3(-108.11,gym.base+h,414),new Vector3(0,0,1))
    const hit=ray.intersectObject(mesh)[0]
    expect(hit.point.z).toBeGreaterThan(416.05)
    const j=hit.face.a*3
    expect(b.c[j]).toBeGreaterThan(2*b.c[j+1])
  }
  expect(front(-108.11,2.06)).toBeCloseTo(416.147,2)
})

test('the aggregate wall bends around the north corner above all three bike racks', () => {
  for (const x of [-76.54,-75.93,-75.17,-74.41,-73.25]) {
    for (const h of [.72,1.82,2.165,2.61])
      expect(front(x,h)).toBeCloseTo(415.05,2)
    expect(contacts.hits(x,415.44,.22,gym.base,gym.base+1.7)).toBe(true)
    expect(contacts.hits(x,414.37,.22,gym.base,gym.base+1.7)).toBe(false)
  }
  // Neither adjacent entrance is narrowed or masked.
  for (const x of [-80.28,-78.82,-77.02]) {
    expect(front(x,1.53)).toBeGreaterThan(416)
    expect(contacts.hits(x,415.5,.1,gym.base,gym.base+1.7)).toBe(false)
  }
  expect(front(-69.88,1.45)).toBeGreaterThan(415.1)
})

test('the projecting coping blocks flight only up to the roof edge', () => {
  for (const x of [-76.24, -74, -73.12]) {
    const flight = y => contacts.hits(x,415.10,.23,gym.base+y-1,gym.base+y+.37)
    expect(flight(3.9)).toBe(true)
    expect(flight(4.4)).toBe(false)
  }
})

test('two lines of raised letters span the pier with a break between the names', () => {
  for (const [h,count] of [[2.29,10],[1.94,9]]) {
    const cols = []
    for (let j=0; j<b.count*3; j+=3) {
      const x=b.p[j], y=b.p[j+1]-gym.base, z=b.p[j+2]
      if (x< -76.68 || x> -73.17 || z<414.99 || z>415.04 || y<h-.033 || y>h+.215) continue
      cols.push(x)
    }
    const xs=[...new Set(cols)].sort((a,b)=>a-b)
    expect(xs.at(-1)-xs[0]).toBeGreaterThan(3.04)
    const gaps=xs.slice(1).map((x,i)=>x-xs[i]).filter(g=>g>.118)
    expect(gaps).toHaveLength(count-1)
    if (count===10) expect(gaps[4]).toBeGreaterThan(Math.max(...gaps.filter((_,i)=>i!==4))+.11)
  }
})
