import { expect, test } from 'vitest'
import { Ray, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { avery, averyBarrier } from '../src/avery'
import { Batch, structure } from '../src/build'
import { placeBuilding } from '../src/foundations'
import { buildingIndex, obscured } from '../src/geo'
import { reflects } from '../src/glazing'
import { passableStep, ride } from '../src/motion'
import { obstruction } from '../src/navigation'
import { stepIndex, walkingSurface } from '../src/stairs'
import { waterEdges } from '../src/water'
import { atAveryLibrary } from '../src/world/averyThreshold'
import { courtCovers } from '../src/world/averyPortico'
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
