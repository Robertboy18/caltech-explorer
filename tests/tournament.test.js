import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { parkGrove, parkSoil, tournamentGate } from '../src/world/athletics/tournament'
import { grid } from './terrainFixture'

test('the Wilson gate rises at the survey pier, clear of both aprons', () => {
  const b = new Batch()
  tournamentGate(b, grid.elevation)
  const vertices = Array.from({length:b.count}, (_,i) => b.p.subarray(3*i, 3*i+3))
  expect(vertices.length).toBeGreaterThan(0)
  const west = vertices.filter(([x, ,z]) => Math.abs(x+228.81)<.53 && Math.abs(z-572.63)<.54)
  const top = Math.max(...west.map(v=>v[1])) - grid.elevation(-228.81,572.63)
  expect(top).toBeGreaterThan(2)
  expect(top).toBeLessThan(2.38)
  // Walkers stop at z=561. Leave the paved notch for the historical
  // marker and the driveway between both sides of the entrance open.
  expect(vertices.every(([x,y,z]) => Number.isFinite(x+y+z) && z>561 &&
    ((x> -232 && z<573.18) || (x> -235.65 && z>578.1)))).toBe(true)
  expect(vertices.some(([x,y,z])=>x> -224 && z<573.11 && y>grid.elevation(x,z)+1.86)).toBe(true)
  expect(vertices.some(([x,y,z])=>x< -234 && z>578.41 && y>grid.elevation(x,z)+1.7)).toBe(true)
  const fine = b.trim.reduce((total, n, i)=>total+(i%2?n:-n),0)
  expect(fine).toBeGreaterThan(0)
  expect((b.count-fine)/3).toBeLessThan(350)
  expect(b.count/3).toBeLessThan(1600)
})

test('both signs are mounted flush with the fence and their lettering', () => {
  const b=new Batch()
  const sides=[], pickets=[]
  const quad=b.quad.bind(b)
  b.quad=(a,c,d,e,...args)=>{
    if (Math.abs(d[1]-a[1])>1.5 && Math.abs(d[2]-a[2])>.02) pickets.push(a)
    quad(a,c,d,e,...args)
  }
  const box=b.box.bind(b)
  b.box=(x,y,z,w,h,d,...args)=>{
    if (d>1 && w<.08 && h>.5) sides.push([x+w/2,x-w/2,z,d])
    box(x,y,z,w,h,d,...args)
  }
  tournamentGate(b,grid.elevation)
  expect(sides).toHaveLength(2)
  for (const [back,front,z,d] of sides){
    const behind=pickets.filter(a=>Math.abs(a[2]-z)<d/2)
    expect(behind.length).toBeGreaterThan(4)
    for (const [x] of behind) {
      expect(back-x).toBeGreaterThan(.001)
      expect(back-x).toBeLessThan(.004)
    }
    // Keep the print just in front of the sign, including at oblique angles.
    const ink=[]
    for (let i=0; i<b.count*3; i+=3) {
      const x=b.p[i]
      if (Math.abs(b.p[i+2]-z)<d/2 && x<front-.0001 && x>front-.026) ink.push(front-x)
    }
    expect(ink.length).toBeGreaterThan(80)
    expect(Math.max(...ink)).toBeLessThan(.004)
  }
})

test('exposed soil follows the Facilities walk notch before the park entrance', () => {
  const plots=[]
  parkSoil(p=>plots.push(p))
  const bed=plots.flat().filter(([x])=>x< -232)
  expect(bed).toContainEqual([-233.78,560.72])
  expect(bed).toContainEqual([-233.13,562.43])
  expect(bed.every(([x,z])=>x>=-236.06 && z<=572.49)).toBe(true)
})

test('irregular stone joints leave a mortar gap between faces in the same plane', () => {
  const b=new Batch(), planes=new Map()
  const quad=b.quad.bind(b)
  b.quad=(a,c,d,e,...args)=>{
    const p=[a,c,d,e], y=p.map(v=>v[1])
    const h=Math.max(...y)-Math.min(...y)
    if (h>.15 && h<.31) {
      const axis=a[0]===c[0] ? 0 : 2
      const key=[axis,a[axis]].join(',')
      const r=p.map(v=>v[2-axis])
      const same=planes.get(key) ?? []
      const rect=[Math.min(...r),Math.min(...y),Math.max(...r),Math.max(...y)]
      for(const [x0,y0,x1,y1] of same) {
        const gap=Math.max(x0-rect[2],rect[0]-x1,y0-rect[3],rect[1]-y1)
        expect(gap).toBeGreaterThan(.001)
      }
      same.push(rect)
      planes.set(key,same)
    }
    quad(a,c,d,e,...args)
  }
  tournamentGate(b,grid.elevation)
  expect(Math.max(...[...planes.values()].map(rows=>rows.length))).toBeGreaterThan(60)
})

test('surveyed crowns frame the Wilson walk without fencing off the pavement', () => {
  const stems = [], shade = []
  parkGrove(stems, (...p) => shade.push(p))
  expect(stems.length).toBeLessThan(24)
  expect(shade).toHaveLength(stems.length)
  expect(stems.some(([x,z,,h]) => Math.hypot(x+229.27,z-561.63)<2 && h>15)).toBe(true)
  // B23 sees leaves over the kerb. The 2024 walk puts the stems on
  // the opposite side of the pavement. Check the top separately.
  expect(stems.some(([x,z,,h,lean]) => Math.hypot(x-h*Math.sin(lean)+238.82,z-548.94)<2 && h>12)).toBe(true)
  const verge=stems.filter(([x,z])=>x> -240 && x< -233 && z>=538 && z<561)
  expect(verge).toHaveLength(3)
  expect(verge.every(([x])=>x> -235.3)).toBe(true)
  for(const [x,z,,h,,,,spread] of stems){
    expect(h*spread).toBeGreaterThan(5)
    expect(x < -239 || x > -235.3).toBe(true)
    expect(x < -251 || x > -235.3).toBe(true)
    expect(z < 571 || z > 581).toBe(true)
    expect(stems.filter(([u,v])=>Math.hypot(u-x,v-z)<3)).toHaveLength(1)
  }
})
