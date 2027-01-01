import { expect, test } from 'vitest'
import { MeshLambertMaterial, Matrix4 } from 'three'
import { leafGeometry } from '../src/world/grounds/grove'
import { allees, lakePaving } from '../src/world/city/lakePaving'
import { Batch } from '../src/engine/build'
import { finishTable } from '../src/materials/finishTable'
import { fringe } from '../src/world/city/valleyEdge'
import { valleyTexture } from '../src/world/city/valley'
import { grid } from './terrainFixture'
import campus from '../public/data/campus.json'
import survey from '../public/data/terrain.json'

// Test the actual horizontal spans, including a profile with both ends outside.
test('no regional tree or house backdrop cuts across the measured Lake blocks', () => {
  const g = fringe(survey.near, () => -32, valleyTexture().image.data)
  const p = g.attributes.position
  let crossings = 0
  for (let k = 0; k < p.count; k += 4) {
    for (let j = 0; j <= 180; j++) {
      const x = p.getX(k) + j / 180 * (p.getX(k+2) - p.getX(k))
      const z = p.getZ(k) + j / 180 * (p.getZ(k+2) - p.getZ(k))
      if (x >= -793 && x <= -500 && z >= -405 && z <= 211) {
        crossings++
        break
      }
    }
  }
  g.dispose()
  expect(crossings).toBe(0)
})

test('the stepped Bullock’s wings stand west of the median in one compact draw', async () => {
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const mesh = lakeAvenue(new Batch(), grid.elevation, finishTable())
  expect(mesh.castShadow).toBe(false)
  expect(mesh.userData.range).toBeUndefined()
  const g = mesh.geometry
  const p = g.attributes.position
  expect(g.index.count / 3).toBeLessThan(6800)
  expect(g.groups).toHaveLength(0)
  const highest = (x1,x2,z1,z2) => {
    let h = -Infinity
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      if (x>=x1 && x<=x2 && z>=z1 && z<=z2) h=Math.max(h,p.getY(i))
    }
    return h
  }
  g.computeBoundingBox()
  expect(g.boundingBox.max.x).toBeLessThan(-500)
  expect(g.boundingBox.min.x).toBeLessThan(-755)
  expect(g.boundingBox.min.y).toBeGreaterThan(-6)
  expect(g.boundingBox.max.y).toBeLessThan(33)
  const west = highest(-758,-735,-190,-163)
  const east = highest(-691,-667,-180,-148)
  expect(west).toBeGreaterThan(23)
  expect(west).toBeLessThan(26)
  expect(east).toBeGreaterThan(18.8)
  expect(east).toBeLessThan(21.5)
  expect(highest(-633,-575,-280,-210)).toBeGreaterThan(16)
  expect(highest(-654,-638,-251,-40)).toBeLessThan(17)
  expect(highest(-735,-625,-19,100)).toBeGreaterThan(15)
  g.dispose()
})

test('Lake connects Del Mar, San Pasqual and California with no new player routes', async () => {
  const { lakeRoads } = await import('../src/world/city/lakePaving')
  // The city paint must meet the existing surveyed ends without a gap.
  for (const [x,z] of [[-562.45,-355.65],[-569.67,-17.9],[-591.89,201.16]]) {
    const road = lakeRoads.find(([points]) => points.some(([a,b]) => a===x && b===z))
    expect(road).toBeDefined()
    expect(road[0].some(([a]) => a < -640)).toBe(true)
  }
  const axis = lakeRoads.find(([p]) => p[0][1] <= -400 && p.at(-1)[1] >= 208 && Math.abs(p[0][0]+647)<4)
  expect(axis[1]).toBeGreaterThanOrEqual(18)
})

test('the lot asphalt avoids the lawn recovery branch of the terrain shader', () => {
  let tone
  const noop = ()=>{}
  const ctx={save:noop,beginPath:noop,rect:noop,clip:noop,restore:noop,
    fillRect(x,z,w,d) {
      if (x<=-550 && x+w>=-550 && z<=-117 && z+d>=-117) tone=this.fillStyle
    }}
  lakePaving(ctx,noop,noop)
  const [r,g,b] = tone.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16))
  // detail.js tests both red and green above blue for the grass edge.
  expect(Math.min(r,g)).toBeLessThanOrEqual(b)
})

function blocks() {
  const boxes = [], batch = new Batch()
  const box = batch.box.bind(batch)
  batch.box = (...a) => { boxes.push(a); box(...a) }
  return {boxes,batch}
}

test('the two inclined porch columns meet the actual grade and span to the underside', async () => {
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const {boxes,batch} = blocks()
  const g = lakeAvenue(batch,grid.elevation,finishTable()).geometry
  const posts = boxes.filter(a=>a[8])
  expect(posts).toHaveLength(2)
  const cap = grid.elevation(-713,-151) + 8.93
  for(const [x,y,z,,h,,,,angle] of posts) {
    const foot = x + h/2*Math.sin(angle)
    const half = h/2*Math.cos(angle)
    expect(y-half).toBeLessThanOrEqual(grid.elevation(foot,z))
    expect(y+half).toBeGreaterThanOrEqual(cap)
    expect(y+half).toBeLessThan(cap+.15)
  }
  g.dispose()
})

test('the two north facades end on distinct planes without overlapping display bays', async () => {
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const {boxes,batch} = blocks()
  const g = lakeAvenue(batch,grid.elevation,finishTable()).geometry
  const wings = boxes.filter(a=>a[7]===.325)
  expect(wings.length).toBeGreaterThanOrEqual(4)
  for (const [i,a] of wings.entries()) for (const b of wings.slice(i+1)) {
    if (Math.abs(a[1]-b[1]) >= (a[4]+b[4])/2) continue
    expect(Math.abs(a[5]-b[5])).toBeGreaterThan(.16)
  }
  const west = boxes.filter(([x,,z,w,h])=>Math.abs(x-w/2+736)<.01 && z < -200 && h>7)
    .sort((a,b)=>a[2]-b[2])
  expect(west).toHaveLength(2)
  expect(west[0][2]+west[0][5]/2).toBeLessThan(west[1][2]-west[1][5]/2)
  g.dispose()
})

test('foreground trees reuse instanced leaf sprays without painting new textures or casting shadows',async()=>{
  const { lakeCrowns } = await import('../src/world/city/lakeAvenue')
  const source = {geometry:leafGeometry(0,()=>.5),material:new MeshLambertMaterial()}
  const foliage = lakeCrowns(source,grid.elevation)
  expect(foliage.isInstancedMesh).toBe(true)
  expect(foliage.material).toBe(source.material)
  expect(foliage.castShadow).toBe(false)
  expect(foliage.count).toBeGreaterThan(100)
  expect(foliage.count*foliage.geometry.attributes.position.count/3).toBeLessThan(12000)
  const matrix = new Matrix4()
  let foreground=0
  for (let i=0; i<foliage.count; i++) {
    foliage.getMatrixAt(i,matrix)
    const [x,y,z] = matrix.elements.slice(12,15)
    expect(x).toBeLessThan(-500)
    expect(y).toBeCloseTo(grid.elevation(x,z),3)
    if (x > -525) foreground++
  }
  expect(foreground).toBeGreaterThan(12)
  source.geometry.dispose()
  source.material.dispose()
  foliage.dispose()
})

test('no avenue tree grows through a shop, parking deck or store wing', async () => {
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const {boxes,batch} = blocks()
  const g = lakeAvenue(batch,grid.elevation,finishTable()).geometry
  const hits=[]
  allees((x,z,h)=>{
    const grade=grid.elevation(x,z)
    for (const [u,y,v,w,r,d,,yaw=0] of boxes) {
      if(y+r*.5<grade || y-r*.5>grade+h || w<2 || d<2) continue
      const a = (x-u)*Math.cos(yaw)-(z-v)*Math.sin(yaw)
      const c = (x-u)*Math.sin(yaw)+(z-v)*Math.cos(yaw)
      if(Math.abs(a)<w*.5+.24 && Math.abs(c)<d*.5+.24)
        hits.push([Math.round(x),Math.round(z),u,v])
    }
  })
  g.dispose()
  expect(hits).toEqual([])
})

test('tree wells clear the measured service aisles and the parked cars', async () => {
  const lanes = []
  for (const [points,w,k] of campus.paths) {
    if (k !== 'service') continue
    for (let i=1;i<points.length;i++) {
      const [x,z] = points[i-1], [u,v] = points[i]
      if (Math.min(x,u)<-510) lanes.push([x,z,u-x,v-z,w/2])
    }
  }
  const wells = []
  allees((x,z)=>{
    wells.push([x,z])
    for(const [u,v,dx,dz,r] of lanes) {
      const t = Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz || 1)))
      const d = Math.hypot(x-u-dx*t,z-v-dz*t)
      if(d<r+1) expect(d,[x,z].join(',')).toBeGreaterThanOrEqual(r+1)
    }
  })
  const { shopperBays } = await import('../src/world/city/lakePaving')
  const cars=[]
  shopperBays((x,z,paint) => {
    if (!paint) return
    for (const [a,b] of wells) if(Math.abs(x-a)<2)
      expect(Math.abs(z-b)).toBeGreaterThan(3.1)
    cars.push([x,z])
  })
  expect(cars.length).toBeGreaterThan(120)
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const batch = new Batch()
  const g = lakeAvenue(batch,grid.elevation,finishTable()).geometry
  const p = g.attributes.position
  for (const [x,z] of cars) if(x> -529) {
    let high = -Infinity
    for(let i=0;i<p.count;i++) if(Math.abs(p.getX(i)-x)<1.08 && Math.abs(p.getZ(i)-z)<2.35)
      high = Math.max(high, p.getY(i))
    expect(high-grid.elevation(x,z)).toBeGreaterThan(1.35)
    expect(high-grid.elevation(x,z)).toBeLessThan(1.85)
  }
  g.dispose()
})

test('rooftop grilles rest on cabinets with no visible gap',async()=>{
  const { lakeAvenue } = await import('../src/world/city/lakeAvenue')
  const {boxes,batch} = blocks()
  const vents=[], quad=batch.quad.bind(batch)
  batch.quad=(...args)=>{
    if(args[4]==='#726f67') vents.push(args[0])
    quad(...args)
  }
  const g=lakeAvenue(batch,grid.elevation,finishTable()).geometry
  expect(vents.length).toBeGreaterThan(0)
  for(const [x,y,z] of vents) {
    const cabinet=boxes.find(([u,,v,w,,d])=>w===4 && d===3 && Math.abs(u-x)<2 && Math.abs(v-z)<1.5)
    const rise=y-cabinet[1]-cabinet[4]/2
    expect(rise).toBeGreaterThan(0)
    expect(rise).toBeLessThan(.03)
  }
  g.dispose()
})
