import { expect, test, vi } from 'vitest'
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { Batch, structure } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { tennis } from '../src/world/athletics/courtModels'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import data from '../public/data/campus.json'

const ground=grid.elevation
const gym=structuredClone(data.buildings.find(o=>o.code==='001'))
placeBuilding(gym,ground)
const b=new Batch({contacts:createContacts()},[])
structure(b,gym,ground,new Batch(),new Scene())
const mesh=new Mesh(new BufferGeometry(),new MeshBasicMaterial({side:DoubleSide}))
mesh.geometry.setAttribute('position',new BufferAttribute(b.p.subarray(0,b.count*3),3))
function inwards(x,y) {
  return new Raycaster(new Vector3(x,y,417.91),new Vector3(0,0,1)).intersectObject(mesh)[0]?.point.z
}

test('the north service enclosure has a low ribbed kick, a steel mid rail and a high sill',()=>{
  for(let x=-63.95;x<=-40.4;x+=.2) {
    for(const y of [-3.56,-2.18,-.63]) {
      const z=inwards(x,y)
      expect(z,[x,y].join()).toBeLessThan(418.36)
      expect(z).toBeGreaterThan(418.16)
    }
  }
  // Unobstructed view through the mesh to alternating equipment and screens.
  const depths=new Set()
  for(let x=-63.9;x< -40;x+=.1) depths.add(Math.round(inwards(x,-1.23)*100))
  expect(depths.size).toBeGreaterThan(6)
  // The low rooms at the sides keep their established wall and threshold.
  expect(inwards(-47.1,-1.69)).toBeGreaterThan(418.22)
})

test('the arched edge follows the curved cap and is trimmed in white panels',()=>{
  const roof=gym.base+gym.h, half=20.42, radius=(half*half+7.37**2)/(2*7.37)
  for(const x of [-77.04,-63,-59.9,-53,-43.5]) {
    const top=roof+7.37+Math.sqrt(radius**2-(x+59.9)**2)-radius
    expect(inwards(x,top-.08),String(x)).toBeLessThan(420.46)
    // The central lantern starts 3.5 m behind the edge. The rest is sky.
    const above=inwards(x,top+.45)
    if (Math.abs(x+59.9)<3.325) expect(above).toBeCloseTo(424,4)
    else expect(above).toBeUndefined()
  }
  // Panel joints must be filtered with the wall. Two overlapping
  // layers of geometry shimmer at the length of the tennis drive.
  for(const x of [-72,-67.64,-61,-55,-49,-46]) {
    const ray=new Raycaster(new Vector3(x,roof+2.76,417.91),new Vector3(0,0,1))
    const faces=ray.intersectObject(mesh).filter(h=>h.point.z<420.75)
    expect(faces).toHaveLength(1)
    expect(faces[0].point.z).toBeCloseTo(420.5,4)
    expect(b.panes[faces[0].face.a]).toBe(9)
  }
})

test('the steel edge and ochre headers sit in front of their backing',()=>{
  for (const x of [-42.8,-52,-60.77])
    expect(inwards(x,gym.base+3.242)).toBeLessThan(418.2)
  for (const [u,h] of [[6.5,2.21],[9.69,3.15],[18,3.12]]) {
    const ray=new Raycaster(new Vector3(-39.81-u,gym.base+h-.05,417.91),new Vector3(0,0,1))
    const hits=ray.intersectObject(mesh).filter(r=>r.point.z<418.5 && r.point.z>418.36)
    expect(hits.length).toBeGreaterThanOrEqual(2)
    expect(hits[1].point.z-hits[0].point.z).toBeGreaterThan(.004)
  }
})

test('the north gym screen uses the existing fine diamond fence draw',()=>{
  const context={beginPath(){},moveTo(){},lineTo(){},stroke(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  const meshes=[]
  try {
    tennis({add:m=>meshes.push(m)},new Batch({contacts:createContacts(),bench(){}},[]),ground)
    expect(meshes.length).toBe(1)
    const {position:p}=meshes[0].geometry.attributes
    const screen=[]
    for(let j=0;j<p.count;j++)
      if(p.getZ(j)>418.18&&p.getZ(j)<418.37&&p.getX(j)>-65&&p.getX(j)<-39.5)
        screen.push([p.getX(j),p.getY(j)])
    expect(screen).toHaveLength(6)
    expect(Math.min(...screen.map(v=>v[0]))).toBeLessThan(-64.6)
    expect(Math.max(...screen.map(v=>v[0]))).toBeGreaterThan(-40)
    expect(Math.min(...screen.map(v=>v[1]))).toBeLessThan(-3.3)
    expect(Math.max(...screen.map(v=>v[1]))).toBeGreaterThan(-.7)
  } finally { vi.unstubAllGlobals() }
})
