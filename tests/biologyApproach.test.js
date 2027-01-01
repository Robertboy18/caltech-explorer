import { test, expect, vi } from 'vitest'
import { DataUtils } from 'three'
import { isWindow, reflects } from '../src/materials/glazing'
import { finishTable } from '../src/materials/finishTable'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { biologyApproach, mallSigns } from '../src/world/beckman/mallAccess'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { mallHall } from '../src/world/baxter/mallHalls'
import { passableStep, ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'
import campus from '../public/data/campus.json'

const o=structuredClone(campus.buildings.find(b=>b.code==='076'))
const z=-94.525
const ground=grid.elevation
placeBuilding(o, ground)
const at=buildingIndex([o]), wet=waterEdges(campus)
const steps=stepIndex()
steps.contacts=createContacts()
const b=new Batch(steps)
mallHall(b,o)
biologyApproach(b)
const floor=walkingSurface(survey, ground, steps)
floor.contacts=steps.contacts
const block=(x,z,wheel)=>obstruction(at,wet,floor,x,z,undefined,!wheel,wheel)

test('all three treads meet the folded door bay on one level landing', () => {
  for (const offset of [-1.98,0,1.98]) {
    const line=z+offset
    for(const [x,y] of [[-39.55,2.17],[-39.97,2.32],[-40.32,2.47],[-41.45,2.47],[-44.93,2.47]])
      expect(floor(x,line)).toBeCloseTo(y)
    for(let i=0;i<88;i++) {
      const x=-37.6-.073*i
      const a=floor(x,line),c=floor(x-.073,line)
      expect(passableStep(a,c)&&passableStep(c,a)).toBe(true)
      expect(block(x,line,false)).toBeFalsy()
    }
    const p={x:-37.6,z:line,yaw:-Math.PI/2}
    expect(ride(p,0,5.9,floor,block)).toBe(true)
    expect(p.x).toBeCloseTo(-43.5,1)
    expect(ride(p,0,-5.9,floor,block)).toBe(true)
    expect(p.x).toBeCloseTo(-37.6,1)
  }
})

test('both pale cheeks block wheels across the step edge, with headroom above', () => {
  for (const dir of [-1,1]) {
    const v=z+dir*2.86
    for(const x of [-39.5,-40.38,-41.2]) {
      expect(block(x,v,true)).toBeTruthy()
      expect(steps.solids.hits(x,v,.08,3.08,4)).toBe(false)
    }
  }
  expect(block(-43.5,-95,false)).toBeFalsy()
  expect(block(-45.39,z,false)).toBeTruthy()
})

test('opposing stone markers share a sheet with outward lettering and low contacts', () => {
  const lines=[], labels=[]
  vi.stubGlobal('document', { createElement: () => ({getContext:()=>({fillText:text=>lines.push(text)})}) })
  try {
    mallSigns({add:m=>labels.push(m)}, b, ground)
  } finally {
    vi.unstubAllGlobals()
  }
  expect(lines.slice(0,3)).toEqual(['DONALD E BAXTER M D','HALL OF THE HUMANITIES','AND SOCIAL SCIENCES'])
  expect(lines.slice(3)).toEqual(['THE MABEL AND ARNOLD BECKMAN','LABORATORIES','OF BEHAVIORAL BIOLOGY'])
  expect(labels).toHaveLength(1)
  const geo=labels[0].geometry
  geo.computeVertexNormals()
  for(const [x,v,s] of [[-6.196,-89.23,-1],[-38.68,-89.12,1]]){
    const ids=Array.from({length:geo.attributes.position.count},(_,i)=>i)
      .filter(i=>Math.abs(geo.attributes.position.getX(i)-x)<.2)
    expect(ids.length).toBeGreaterThanOrEqual(4)
    for(const i of ids)expect(geo.attributes.normal.getX(i)).toBeCloseTo(s)
    const y=ground(x,v)
    expect(steps.contacts.hits(x,v,.03,y+.08,y+.5)).toBe(true)
    expect(steps.contacts.hits(x,v,.03,y+.77,y+1.2)).toBe(false)
  }
})

test('the side walks meet both ends of the landing behind the capped cheeks', () => {
  for(const x of [-41.97,-42.5,-43.33,-44.76]){
    for(const dir of [-1,1]){
      const v=z+dir*2.67
      expect(Math.abs(floor(x,v)-2.47)).toBeLessThan(.11)
      expect(block(x,v,false)).toBeFalsy()
      const p={x,z:z+dir*1.6,yaw:dir===1?Math.PI:0}
      expect(ride(p,0,3.4,floor,block)).toBe(true)
      expect(p.z).toBeCloseTo(z+dir*5,1)
    }
  }
})

test('the glass and transom lights survive packing for the night shader', () => {
  const batch=new Batch(stepIndex())
  mallHall(batch,o)
  const table=finishTable()
  const geo=batch.mesh(table).geometry
  const {position,glazing,finish}=geo.attributes
  const colors=table.texture().image.data
  let panes=0, lamps=0, seams=0
  for(const i of geo.index.array){
    if(position.getX(i)< -46.5 || position.getX(i)> -45.1 || Math.abs(position.getZ(i)-z)>3.34)
      continue
    const y=position.getY(i)
    const intensity=DataUtils.fromHalfFloat(colors[4*finish.getX(i)+3])
    if(isWindow(glazing.getX(i)) && Math.abs(intensity-.079)<.001 && y>=4.79) panes++
    // Reflection gradients between the real mullions are continuous,
    // rather than six little windows with a sill at every band.
    if(y>5.94 && Math.abs(intensity-.079)<.001 && (glazing.getX(i) & 32))seams++
    if([4.942,5.062].some(v=>y>=v-.001&&y<=v+.08) && intensity>.3) lamps++
  }
  expect(panes).toBe(21*6)
  expect(lamps).toBe(6*6)
  expect(seams).toBe(0)
  expect(reflects('#393634')).toBe(0) // same dark paint already used in North Court
})
