import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { mappedStairs, stepIndex } from '../src/gameplay/stairs'
import { walkingRoutes } from '../src/gameplay/walkers'
import { alignPaths } from '../src/world/grounds/alignPaths'
import data from '../public/data/campus.json'
import { benchInReach } from '../src/gameplay/benchReach'
import { grid, survey } from './terrainFixture'
import { associatesCourt, associatesTrees, associatesPaving, treeWells } from '../src/world/grounds/associates'
import { gardenFloor } from '../src/world/grounds/associatesPlan'

const g=grid.elevation
test('a brick perimeter frames the lower sand without painting the street or the two entrances',()=>{
  const areas=[]
  associatesPaving({save(){},restore(){},fillRect(x,z,w,d){
    areas.push({x,z,w,d,t:this.fillStyle})
  }},()=>{})
  for(const [x,z,sand] of [[12,11,true],[12,32,true],[2,31,false],[21,34,false],
    [14,44,false],[12,2],[26,36],[10,47]]) {
    const patch=areas.findLast(p=>x>p.x&&z>p.z&&x<p.x+p.w&&z<p.z+p.d)
    expect(gardenFloor(x,z)).toBe(!!patch)
    expect(patch?.t).toBe(sand===undefined?undefined:sand?'#dcc79f':'#a47a5c')
  }
})

function court() {
  const steps=stepIndex(), seats=[], contacts=createContacts(), trees=[]
  const batch=new Batch(Object.assign(steps,{contacts,bench(x,z,y,w,d,yaw,chair=false,lip=.05){
    const s={x,z,y,w,d,yaw,chair}
    seats.push(s)
    contacts.box(x,z,w,d,yaw,y-.65,y+lip,s)
  }}),[])
  associatesCourt(batch,g)
  associatesTrees(trees,()=>{})
  const floor=(x,z)=>steps.height(x,z,g(x,z))
  return {batch,seats,trees,contacts,floor}
}

test('low garden wall follows the two LA B23 runs with a rideable opening',()=>{
  const {contacts,floor}=court()
  for(const x of [1,7,10.4,13.65,18,21])
    expect(contacts.hits(x,18,.12,-.4,.04)).toBe(true)
  let height=floor(12,17)
  const rise=new Set()
  for(let i=0;i<=70;i++){
    const z=17+i*.05, y=floor(12,z)
    expect(Math.abs(height-y)).toBeLessThan(.16)
    if (height-y>.045) rise.add(y)
    height=y
  }
  expect(rise.size).toBe(3)
})

test('the garden gates, lounge and actual central walk stay clear of furniture and forks',()=>{
  const {contacts,floor,trees}=court()
  expect(trees.filter(t=>t[1]>22 && t[6]==='olive')).toHaveLength(6)
  for(const [x,z,,h,,,species,spread] of trees){
    expect(species).toBe('olive')
    expect(h).toBeGreaterThan(6)
    expect(spread).toBeGreaterThan(0)
    expect(contacts.hits(x,z,.7,g(x,z),g(x,z)+1.92)).toBe(false)
  }
  function clear(x,z) {
    const y=floor(x,z)
    return !contacts.hits(x,z,.55,y+.03,y+1.96) &&
      !trees.some(([u,v])=>Math.hypot(x-u,z-v)<1.4)
  }
  for(let x=-3;x<25;x+=.12) {
    expect(clear(x,3.47)).toBe(true)
    expect(clear(x,38.45)).toBe(true)
  }
  for(let z=3.5;z<45;z+=.15) {
    expect(clear(12.1,z)).toBe(true)
    if(z>21) expect(clear(10.25,z)).toBe(true)
  }
})

test('stone seating on the upper side and slatted benches face the garden',()=>{
  const {seats,contacts,batch}=court()
  const benches=seats.filter(s=>!s.chair)
  expect(benches.filter(s=>s.z<18)).toHaveLength(1)
  expect(benches.some(s=>s.x<5&&s.z>22)).toBe(true)
  expect(benches.some(s=>s.x>18&&s.z>22)).toBe(true)
  for(const s of benches) {
    const x=s.x+Math.sin(s.yaw), z=s.z+Math.cos(s.yaw)
    expect(contacts.hits(x,z,.26,g(x,z)+.03,g(x,z)+1.82)).toBe(false)
    expect(benchInReach(benches,{x,z},g(x,z),1.65,
      (u,v,h)=>contacts.hits(u,v,.04,h,h+.04))).toBe(s)
  }
  expect(batch.count/3).toBeLessThan(2600)
})

function links() {
  const paths=data.paths.filter(([a])=>a.some(([x,z])=>x===10.15 && z===16.6 || x===10.12 && z===14.75))
  return alignPaths(paths)
}

test('the student walk and both map links cross the open stair, not the return wall',()=>{
  const {floor,contacts}=court()
  floor.contacts=contacts
  const paths=links(), route=paths.find(([[,b]])=>b[1]===38.45)
  const walks=walkingRoutes({paths:[route],buildings:[]},floor,()=>false)
  expect(walks).toHaveLength(1)
  const [[foot,head]]=paths.find(([, ,kind])=>kind==='steps')
  expect(foot).toEqual(route[0][0])
  const [upper]=paths.find(([line])=>line.some(([x,z])=>z===3.47&&x===10.15))
  expect(head).toEqual(upper[0])
  expect(upper[1][0]).toBeCloseTo(12.1)
  for(const [x,z] of [foot,head]) expect(x).toBeCloseTo(12.1)
  expect(head[1]).toBeLessThan(17.8)
  expect(foot[1]).toBeGreaterThan(19.1)
})

test.each([survey,g,(x,z)=>-z*.25])('no second flight under the fitted treads for grade sample %#',height=>{
  const batch=new Batch(Object.assign(stepIndex(),{contacts:createContacts(),shrubs:[],bench(){}}),[])
  const treads=[]
  const tread=batch.tread.bind(batch)
  batch.tread=(x,y,z,...args)=>{
    if(x>9&&x<14&&z>14&&z<20)treads.push(z)
    tread(x,y,z,...args)
  }
  mappedStairs(batch,{paths:links()},height,g)
  associatesCourt(batch,g)
  expect(treads).toHaveLength(3)
})

test('bare earth around each olive, including the retained trunk by the garden gate',()=>{
  const trees=[[22,42,3,9],[14,8,3,8],[-8,3,3,10]]
  associatesTrees(trees,()=>{})
  const rings=[]
  treeWells({save(){},restore(){},beginPath(){},arc(x,z,r){rings.push({x,z,r})},fill(){}},trees)
  const row=trees.filter(([x,z])=>z>22)
  expect(row).toHaveLength(6)
  expect(rings).toHaveLength(6)
  for(const [x,z] of row) {
    const ring=rings.find(a=>a.x===x&&a.z===z)
    expect(ring?.r).toBeGreaterThan(.61)
    expect(ring?.r).toBeLessThan(1.12)
  }
})
