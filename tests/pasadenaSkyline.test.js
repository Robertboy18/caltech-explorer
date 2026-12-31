import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { valleyTexture } from '../src/valley'
import { fringe } from '../src/valleyEdge'
import { grid } from './terrainFixture'
import { terrainEdge } from '../src/terrainGrid'
import { valleyFloor, valleyGrid } from '../src/world/valleyJoin'
import terrain from '../public/data/terrain.json'
import campus from '../public/data/campus.json'

test('near skyline silhouettes no longer come from vertical cards in the foreground', async () => {
  const far = valleyGrid(terrain,terrainEdge(grid))
  const g = fringe(terrain.near, valleyFloor(far), valleyTexture().image.data)
  const { readSites } = await import('../src/world/skyline')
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
  const { readSites } = await import('../src/world/skyline')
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
  const { skyline } = await import('../src/world/skyline')
  const night = { value:0 }
  const mesh = skyline(terrain.near,() => 13,night)
  const g = mesh.geometry
  const { position, color, uv } = g.attributes
  expect(g.index.count/3).toBeLessThan(38_000)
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
