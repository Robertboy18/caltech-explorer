import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { valleyTexture } from '../src/world/city/valley'
import { fringe } from '../src/world/city/valleyEdge'
import { grid } from './terrainFixture'
import { terrainEdge } from '../src/engine/terrainGrid'
import { valleyFloor, valleyGrid } from '../src/world/city/valleyJoin'
import terrain from '../public/data/terrain.json'
import campus from '../public/data/campus.json'

test('near skyline silhouettes no longer come from vertical cards in the foreground', async () => {
  const far = valleyGrid(terrain,terrainEdge(grid))
  const g = fringe(terrain.near, valleyFloor(far), valleyTexture().image.data)
  const { readSites } = await import('../src/world/city/skyline')
  const roofs = readSites(readFileSync(new URL('../src/world/skyline.bin',import.meta.url))).filter(row=>row[2])
  const p = g.attributes.position
  let nearest = Infinity, civicSightline = 0, roofClips = 0
  for (let i = 0; i < p.count; i += 4) {
    const x = (p.getX(i)+p.getX(i+2))/2
    const z = (p.getZ(i)+p.getZ(i+2))/2
    nearest = Math.min(nearest,Math.hypot(x,z))
    if (x>-1840 && x< -540 && z>-1260 && z< -352) civicSightline++
    const ax = p.getX(i), az = p.getZ(i), bx = p.getX(i+2), bz = p.getZ(i+2)
    if (Math.abs(x)>2400 || Math.abs(z)>2150) continue
    for (const [u,v,w,d] of roofs) {
      if (Math.max(ax,bx)<u || Math.min(ax,bx)>u+w ||
          Math.max(az,bz)<v || Math.min(az,bz)>v+d) continue
      const a = (u-ax)/(bx-ax), b = (u+w-ax)/(bx-ax)
      const c = (v-az)/(bz-az), f = (v+d-az)/(bz-az)
      if (Math.max(0,Math.min(a,b),Math.min(c,f)) <= Math.min(1,Math.max(a,b),Math.max(c,f))) {
        roofClips++
        break
      }
    }
  }
  expect(p.count).toBeGreaterThan(8000)
  expect(roofClips).toBe(0)
  expect(nearest).toBeGreaterThan(1340)
  expect(civicSightline).toBe(0)
  g.dispose()
  far.dispose()
})

test('coarse roof estimates leave every surveyed footprint, office court and civic block intact', async () => {
  const { readSites } = await import('../src/world/city/skyline')
  const input = readFileSync(new URL('../src/world/skyline.bin',import.meta.url))
  expect(input.length).toBeLessThan(22_000)
  expect(() => readSites(input.subarray(0,input.length-2))).toThrow()
  const rows = readSites(input)
  const lots = campus.buildings.map(b => {
    const xs=b.p.map(t=>t[0]), zs=b.p.map(t=>t[1])
    return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
  })
  lots.push([-793,-546,-497,211],[-1730,-1160,-1640,-1046],[-495,-575,495,561])
  let conflicts=0, roofs=0, trees=0, towers=0
  const occupied=new Set()
  for (const [x,z,w,d,h] of rows) {
    if (w===0) {
      if(d<2 || d>10 || h<5 || h>28) throw Error('Invalid crown')
      trees++
    } else {
      for(let j=z; j<z+d; j+=4) for(let i=x; i<x+w; i+=4) {
        const key=i+16384*j
        if (occupied.has(key)) throw Error('Overlapping rooftop')
        occupied.add(key)
      }
      if (h>35 && z< -600 && x< -300) towers++
      roofs++
    }
    const right=x+(w || d), bottom=z+d, left=w?x:x-d, top=w?z:z-d
    if(lots.some(([a,b,c,u]) => right>a && bottom>b && left<c && top<u)) conflicts++
  }
  expect(conflicts).toBe(0)
  expect(roofs).toBeGreaterThan(500)
  expect(trees).toBeGreaterThan(1400)
  expect(towers).toBeGreaterThan(10)
})

test('the skyline preserves daylight and night in a single indexed unshadowed batch', async () => {
  const { skyline } = await import('../src/world/city/skyline')
  const night = { value:0 }
  const mesh = skyline(terrain.near,() => 13,night)
  const g = mesh.geometry
  const { position, color, uv } = g.attributes
  // Uneven two-tier crowns cost about 10,000 triangles over five-sided ones.
  expect(g.index.count/3).toBeLessThan(45_000)
  expect(g.groups).toHaveLength(0)
  expect(uv.count).toBe(position.count)
  expect(color.count).toBe(position.count)
  expect(mesh.castShadow || mesh.receiveShadow).toBe(false)
  let high = 0, wall = 0
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), z=position.getZ(i), y=position.getY(i)
    if (!Number.isFinite(x+z+y)) throw Error('Invalid profile position')
    high = Math.max(high,y)
    if (uv.getY(i)>0) wall++
  }
  expect(wall).toBeGreaterThan(1700)
  expect(high).toBeGreaterThan(62)
  expect(high).toBeLessThan(90)
  const s = { uniforms:{}, vertexShader:'#include <begin_vertex>', fragmentShader:'#include <opaque_fragment>' }
  mesh.material.onBeforeCompile(s)
  expect(Object.values(s.uniforms)).toContain(night)
  g.dispose()
  mesh.material.dispose()
})

test('City Hall presents the tall west dome, four cupolas and a low east arcade across a clear court', async () => {
  const { skyline } = await import('../src/world/city/skyline')
  const base = 26
  const mesh = skyline(terrain.near,() => base,{ value:0 })
  const g = mesh.geometry, p = g.attributes.position
  const peaks = new Float32Array(4)
  let tip = 0, tile = 0, court = 0
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i)+1712.9, z = p.getZ(i)+1104.3
    if (x < -13 || x > 68 || Math.abs(z)>54) continue
    const y = p.getY(i)-base
    const r = Math.hypot(x,z)
    if (r<1.5) tip = Math.max(tip,y)
    if (r<9 && y>42 && y<50.4 && g.attributes.color.getX(i)>2*g.attributes.color.getY(i)) tile++
    if (Math.abs(z)<24 && x>17 && x<46 && y>3) court++
    for (let corner=0;corner<4;corner++) {
      if (Math.hypot(x-(corner%2?47.8:13.9),z-(corner<2?-34:34))<4)
        peaks[corner] = Math.max(peaks[corner],y)
    }
  }
  expect(tip).toBeCloseTo(206*.3048,1)
  expect(tile).toBeGreaterThan(32)
  // These locations are inside the roof faces. Check the rendered side
  // of each surface, including its winding, and the empty court below.
  const height = (x,z) => {
    const ray = new Raycaster(new Vector3(x-1712.9,base+100,z-1104.3), new Vector3(0,-1,0))
    return ray.intersectObject(mesh,false)[0]?.point.y-base
  }
  const east = height(54,0), north = height(30.6,-45.3)
  expect(Number.isNaN(height(30,0))).toBe(true)
  expect(height(30.6,45.3)).toBeCloseTo(18,0)
  expect(height(.5,26)).toBeCloseTo(18,0)
  expect(height(.5,-26)).toBeCloseTo(18,0)
  expect(height(5.5,0)).toBeGreaterThan(47)
  expect(east).toBeGreaterThan(6)
  expect(east).toBeLessThan(9)
  expect(north).toBeCloseTo(18,0)
  expect(court).toBe(0)
  for (const h of peaks) expect(h).toBeCloseTo(31.5,0)
  expect(g.index.array).toBeInstanceOf(Uint16Array)
  expect(p.count).toBeLessThan(65536)
  g.dispose()
  mesh.material.dispose()
})

test('night uplighting falls off up the drum, without tinting ordinary blocks or trees', async () => {
  const { skyline } = await import('../src/world/city/skyline')
  const mesh = skyline(terrain.near,() => 26,{ value:1 })
  const { position:p, uv } = mesh.geometry.attributes
  let washed = 0, fade = 0, spill = 0
  for (let i=0; i<p.count; i++) {
    if (uv.getY(i)>=0) continue
    if (Math.hypot(p.getX(i)+1712.9,p.getZ(i)+1104.3)>15) spill++
    if (uv.getY(i)<-.14) washed++
    if (uv.getY(i)>-.045) fade++
  }
  expect(spill).toBe(0)
  expect(washed).toBeGreaterThan(40)
  expect(fade).toBeGreaterThan(40)
  // Each lit face has its own four vertices. Dark tiles alone are no
  // evidence that the light on a plaster pier weakens toward its top.
  const first = Array.from(uv.array).findIndex((value,i)=>i%2 && value<0)
  expect(first).toBeGreaterThan(0)
  let piers = 0
  for (let i=(first-1)/2; i<p.count; i+=4) {
    const bottom = uv.getY(i)
    if (bottom>=0) continue
    expect(uv.getY(i+1)).toBe(bottom)
    expect(uv.getY(i+2)).toBeCloseTo(bottom*.13,6)
    expect(uv.getY(i+3)).toBeCloseTo(bottom*.13,6)
    if (p.getY(i+3)-p.getY(i)>5 && bottom<-.14) piers++
  }
  expect(piers).toBeGreaterThanOrEqual(16)
  const shader = { uniforms:{}, vertexShader:'#include <begin_vertex>', fragmentShader:'#include <opaque_fragment>' }
  mesh.material.onBeforeCompile(shader)
  expect(shader.fragmentShader).toContain('max(0.,-blockGrid.y)')
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('the lantern light sits inside the cupola, between dark metal uprights', async () => {
  const { civicHall } = await import('../src/world/city/civicHall')
  const uppers = civicHall(()=>0).filter(({points})=>points.every(([,y])=>y>51 && y<=55.55))
  const uprights = uppers.filter(({points})=>points[3][1]-points[0][1]>4)
  expect(uprights).toHaveLength(16)
  for (const part of uprights) {
    expect(part.tint.g).toBeGreaterThan(part.tint.r)
    expect(part.wash || 0).toBe(0)
  }
  expect(uppers.some(face=>face.wash>.3)).toBe(true)
})
