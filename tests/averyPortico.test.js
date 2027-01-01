import { expect, test } from 'vitest'
import { Ray, Raycaster, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { avery, averyBarrier } from '../src/world/avery/avery'
import { Batch, structure } from '../src/engine/build'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured } from '../src/gameplay/geo'
import { reflects } from '../src/materials/glazing'
import { lightMap } from '../src/engine/lighting'
import { lightTexel } from './lightTexel'
import { passableStep, ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { atAveryLibrary } from '../src/world/avery/averyThreshold'
import { courtCovers } from '../src/world/avery/averyPortico'
import { grid, survey } from './terrainFixture'

const house = structuredClone(data.buildings.find(o => o.code === '099'))
placeBuilding(house, grid.elevation)
const at = buildingIndex([house])
const steps = stepIndex(), wet = waterEdges(data)
const ground = walkingSurface(survey,grid.elevation,steps)
const columns=[], boxes=[], signs=[]
avery({
  steps, quad(){}, cyl:(...args)=>columns.push(args), box:(...args)=>boxes.push(args),
},grid.elevation,(...args)=>signs.push(args))

test('the library eave covers a walk, with a wall behind it and no upper storey above the walk',()=>{
  for (const x of [169.86,170.65,171.16]) {
    for (let z=-296; z<-283; z+=.17) {
      expect(at(x,z,5.8),[x,z].join()).toBeFalsy()
      expect(at(x,z,9.6)).toBeFalsy()
      expect(steps.solids.hits(x,z,.05,4.18,6.45)).toBe(false)
    }
    const roof=7.22+(x-169.3)*.235
    expect(steps.solids.hits(x,-289,.06,roof-.12,roof+.12)).toBe(true)
  }
  expect(at(172.4,-289.5,5.8)).toBe(house)
  expect(obscured(at,{x:170.6,y:5.7,z:-294},{x:170.6,y:5.7,z:-281})).toBe(false)
  expect(obscured(at,{x:167,y:5.7,z:-289},{x:208,y:5.7,z:-289})).toBe(true)
  expect(averyBarrier(170,-300.05,1.7,.2)).toBe(true)
})

test('four short risers reach a level landing and let walkers and riders through in both directions',()=>{
  const blocked=(x,z,wheel)=>!!obstruction(at,wet,ground,x,z,undefined,!wheel,wheel)
  for (const z of [-289.9,-289.46,-289.05]) {
    const levels=new Set()
    for (let i=0;i<=82;i++) {
      const x=167+i*.05, y=ground(x,z)
      expect(passableStep(ground(x-.05,z),y)).toBe(true)
      expect(blocked(x,z,false),[x,z].join()).toBe(false)
      expect(obstruction(at,wet,ground,x,z),[x,z].join()).toBeFalsy()
      levels.add(+y.toFixed(2))
    }
    expect([...levels].filter(h=>Math.abs(h-3.62)<.01||Math.abs(h-4.15)<.01)).toHaveLength(2)
    expect(levels.size).toBe(5)
    expect(ground(171.39,z)).toBeCloseTo(4.15,2)
    for (const sign of [1,-1]) {
      const p={x:sign===1?167.1:171.1,z,yaw:sign*Math.PI/2}
      expect(ride(p,0,4,ground,blocked)).toBe(true)
      expect(p.x).toBeCloseTo(sign===1?171.1:167.1)
    }
  }
})

test('the on-foot prompt carries from the approach to the real glazed pair, clear of the flanking bays',()=>{
  for(const x of [167.12,168.71,169.85,171.43]) expect(atAveryLibrary({x,z:-289.46})).toBe(true)
  expect(atAveryLibrary({x:170,z:-292.4})).toBe(false)
  expect(atAveryLibrary({x:172.5,z:-289.46})).toBe(false)
  const batch = new Batch()
  structure(batch,house,grid.elevation,new Batch())
  // Two bronze pull handles on the recessed door. No full-height mesh sealing the eave.
  const inside=[], outside=[]
  for(let i=0;i<batch.p.length;i+=3){
    const [x,y,z]=[batch.p[i],batch.p[i+1],batch.p[i+2]]
    if (Math.abs(z+289.46)>.22 || y<4.4 || y>6.9) continue
    if(x>171.46 && x<171.82) inside.push(x)
    if(x>168.1 && x<168.6) outside.push(x)
  }
  expect(inside.length).toBeGreaterThan(16)
  expect(outside).toEqual([])
})

test('twin round supports share a solid plinth and leave the approach open',()=>{
  for (const [x,z] of [[147.62,-285.87],[157.2,-295.91],[169.24,-291.66],[169.24,-287.26]]) {
    const pair=columns.filter(([X,,Z,r,h])=>Math.hypot(x-X,z-Z)<.41 && r>.08 && h>1.4)
    expect(pair,[x,z].join()).toHaveLength(2)
    expect(boxes.some(([X,Y,Z,w,h,d])=>Math.hypot(X-x,Z-z)<.02 && Math.max(w,d)>.6 && h>.34 && Y<4.73)).toBe(true)
    for(const [X,,Z] of pair) expect(steps.solids.hits(X,Z,.05,4.58,6.1)).toBe(true)
  }
})

test('the planted pots occupy the edges of the library stair without narrowing the aisle',()=>{
  const steps=stepIndex(), shrubs=steps.shrubs=[]
  courtCovers({steps,box(){},quad(){},cyl(){}},grid.elevation)
  for(const z of [-291.66,-287.26,-283.48]) {
    const foot=ground(167.83,z)
    expect(shrubs.some(([x,y,Z])=>Math.abs(x-167.83)<.1&&Math.abs(Z-z)<.1&&y>foot+.4)).toBe(true)
    expect(steps.solids.hits(167.83,z,.1,foot,foot+.39)).toBe(true)
    expect(steps.solids.hits(167,z,.4,foot,foot+2.17)).toBe(false)
  }
})

test('gallery foliage grows from within the pot and the sign meets the west-facing wall',()=>{
  const steps=stepIndex(), shrubs=steps.shrubs=[]
  courtCovers({steps,box(){},quad(){},cyl(){}},grid.elevation)
  for(const [,,,,width] of shrubs) {
    // Lower ring plus its widest UV corner in shrubs.js.
    expect(Math.hypot(.456,.363)*width).toBeLessThan(.282)
  }
  const [x,,,,,yaw]=signs.find(s=>s[4]==='Library')
  expect(yaw).toBe(-Math.PI/2)
  expect(x+.07).toBeGreaterThanOrEqual(172.19)
})

test('flight stops at the rising end of the plaster, clear of the aisle and the air above',()=>{
  for(const z of [-282.94,-295.58]){
    expect(steps.solids.hits(171.5,z,.03,7.19,7.21)).toBe(true)
    expect(steps.solids.hits(171.5,z,.03,6.11,6.48)).toBe(false)
    expect(steps.solids.hits(171.5,z,.03,8.31,8.38)).toBe(false)
  }
})

test('the two recessed leaves use covered glass without synthetic strips across the foot panels',()=>{
  const b=new Batch(), seen=[]
  const quad=b.quad.bind(b)
  b.quad=(a,c,d,e,color,...args)=>{
    if(a[0]>171.7 && a[0]<172.19 && Math.abs((a[2]+c[2])/2+289.46)<.63 &&
        c[2]-a[2]>.79 && c[2]-a[2]<.88 && d[1]-a[1]>2) seen.push(reflects(color))
    return quad(a,c,d,e,color,...args)
  }
  structure(b,house,grid.elevation,new Batch())
  expect(seen).toEqual([17,17])
})

test('one light serves both leaves and both windows of the occupied library',()=>{
  const b=new Batch()
  structure(b,house,grid.elevation,new Batch())
  const levels=[]
  for(let i=0;i<b.count;i++) {
    if((b.panes[i]&31)!==17) continue
    const [x,y,z]=b.p.slice(i*3,i*3+3)
    if(x<171.9 || x>172.14 || y>7 || Math.abs(z+289.46)>5) continue
    levels.push(b.lamps.find(([start,n])=>i>=start && i<start+n)?.[2] ?? 0)
  }
  expect(levels).toHaveLength(24)
  expect(new Set(levels).size).toBe(1)
  expect(levels[0]).toBeGreaterThan(0)
})

test('the room projection covers exactly the four panes and costs no draw across campus',async()=>{
  const { libraryGlass }=await import('../src/world/avery/averyOptics')
  const night={value:0}
  const glass=libraryGlass(house,grid.elevation,night)
  const vertices=glass.geometry.attributes.position
  expect(vertices.count).toBe(24)
  expect(glass.material.depthWrite).toBe(false)
  expect(glass.material.uniforms.lamps).toBe(night)
  expect(glass.material.uniforms.libraryScene.value).toBeNull()
  const b=new Batch()
  structure(b,house,grid.elevation,new Batch())
  const panes=[]
  for(let i=0;i<b.count;i++) if((b.panes[i]&31)===17)
    panes.push(new Vector3().fromArray(b.p,3*i))
  for(let i=0;i<vertices.count;i++){
    const p=new Vector3().fromBufferAttribute(vertices,i)
    expect(panes.some(q=>q.x>p.x && p.distanceTo(q)<.01)).toBe(true)
  }
  for(const z of [-293.01,-289.92,-289,-285.91]){
    const ray=new Raycaster(new Vector3(170,5.54,z),new Vector3(1,0,0))
    expect(ray.intersectObject(glass),String(z)).toHaveLength(1)
  }
  for(const [low,max] of [[false,false],[true,false],[false,true]]){
    glass.userData.range(new Vector3(133,2,55),low,max)
    expect(glass.visible).toBe(false)
    glass.userData.range(new Vector3(167,5.4,-289),low,max)
    expect(glass.visible).toBe(true)
    glass.userData.range(new Vector3(134.8,5.4,-289),low,max)
    expect(glass.visible).toBe(false)
  }
  glass.geometry.dispose()
  glass.material.dispose()
})

test('the door throws a soft pool across the landing which ends before the stairs',()=>{
  const fixtures=[]
  courtCovers({fixtures,box(){},quad(){}},grid.elevation)
  for(const compact of [false,true]) {
    const map=lightMap(fixtures,grid.elevation,[],compact)
    const n=map.userData.window.z
    for(const z of [-293.01,-289.46,-285.91]){
      const light=x=>lightTexel(map,Math.floor(n*(.5+x/2000)),Math.floor(n*(.5-z/2000)),0)
      expect(light(171.4)).toBeGreaterThan(32)
      expect(light(171.4)).toBeLessThan(116)
      expect(light(169.56)).toBeLessThan(8)
      expect(light(168.72)).toBe(0)
      expect(light(174.1)).toBe(0)
    }
    map.dispose()
  }
})

test('the step between survey patches has one continuous surface',()=>{
  for(let j=0;j<105;j++){
    const z=-296.4+.18*j, before=ground(168.999,z), after=ground(169.001,z)
    expect(Math.abs(before-after),String(z)).toBeLessThan(.009)
    expect(Math.abs(before-ground(169,z))).toBeLessThan(.009)
  }
})

test('the roof junction and both ends of the shafts stay closed in both draw ranges',()=>{
  const batch = new Batch()
  batch.posts=[]
  courtCovers(batch,grid.elevation)
  const p=i=>new Vector3().fromArray(batch.p,3*i)
  const trimmed = new Set()
  for(let j=0;j<batch.trim.length;j+=2)
    for(let i=batch.trim[j];i<batch.trim[j+1];i+=3) trimmed.add(i)
  for (const far of [false,true]) {
    function opaque(x,y,z,dx,dz,max) {
      const eye = new Vector3(x,y,z)
      const ray = new Ray(eye,new Vector3(dx,0,dz))
      for(let i=0;i<batch.count;i+=3){
        if(far && trimmed.has(i)) continue
        const hit=ray.intersectTriangle(p(i),p(i+1),p(i+2),false,new Vector3())
        if(hit && eye.distanceTo(hit)<max) return true
      }
      return false
    }
    expect(opaque(171.5,7.42,-295.25,0,-1,.51)).toBe(true)
    for(const y of [4.615,6.49,6.802,6.883])
      expect(opaque(157.38,y,-295.4,0,-1,.61),[y,far].join()).toBe(true)
  }
})

test('the two library sidelights match the indoor position, sill and head',()=>{
  const b = new Batch()
  const segments=[]
  const quad=b.quad.bind(b)
  b.quad=(a,c,d,e,...args)=>{
    if(a[0]>171.7 && a[0]<172.19) segments.push([a,c,d,e])
    return quad(a,c,d,e,...args)
  }
  structure(b,house,grid.elevation,new Batch())
  for(const s of [-1,1]){
    const z=-289.46+s*3.55
    expect(segments.some(q=>{
      const zs=q.map(v=>v[2]), ys=q.map(v=>v[1])
      return Math.abs((Math.max(...zs)+Math.min(...zs))/2-z)<.03 &&
        Math.abs(Math.max(...zs)-Math.min(...zs)-2.116)<.02 &&
        Math.abs(Math.min(...ys)-4.706)<.02 && Math.abs(Math.max(...ys)-6.914)<.02
    }),String(z)).toBe(true)
  }
})
