import { test, expect, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { garageFront } from '../src/world/athletics/p3'
import { grid } from './terrainFixture'

function built() {
  const b = new Batch()
  const calls=vi.spyOn(b,'box')
  garageFront(b,grid.elevation)
  const boxes = calls.mock.calls.filter(([, ,z])=>z>=275 && z<=289)
  const solid = (x,y,z)=>boxes.some(([u,h,v,w,H,d,,a=0,r=0])=>{
    const c=Math.cos(r), s=Math.sin(r)
    return a===0 && Math.abs(z-v)<=d/2+.001 && Math.abs((x-u)*c+(y-h)*s)<=w/2+.001 &&
      Math.abs((y-h)*c-(x-u)*s)<=H/2+.001
  })
  return {b,solid,boxes}
}

test('the tiled ridge runs north to south beside the flat enclosure cap',()=>{
  const {b,solid}=built()
  // World elevations converted from the roof returns relative to paving.
  for (const z of [281.45,283.6,286.2,287.62]) {
    for (const [x,y] of [[-58.95,.25],[-57.2,.83],[-55.64,1.36],[-53.26,.57],[-52.51,.32]]) {
      expect(solid(x,y,z),[x,y,z].join()).toBe(true)
      expect(solid(x,y+.34,z)).toBe(false)
    }
  }
  for (const x of [-58.65,-56.2,-52.84]) {
    expect(solid(x,2.295,278.2)).toBe(true)
    expect(solid(x,2.63,278.2)).toBe(false)
  }
  expect(b.count/3).toBeLessThan(7200)
})

test('stone post bases, header, centre rail and lower opening meet the grade',()=>{
  const {solid}=built()
  for(const x of [-58.36,-52.97]) for(const z of [281.54,287.28])
    for(let y=-2.83;y<.17;y+=.05) expect(solid(x,y,z),[x,y,z].join()).toBe(true)
  for(let x=-57.85;x<=-52.86;x+=.08) expect(solid(x,-.062,281.54)).toBe(true)
  for(let z=283.16;z<284.5;z+=.095) expect(solid(-55.5,-1.78,z)).toBe(false)
  for(let x=-57.975;x< -54.175;x+=.1) expect(solid(x,-1.78,284.625)).toBe(true)
  expect(solid(-53.38,-1.78,283.85)).toBe(false)
  expect(solid(-54.125,-4.63,285.55)).toBe(true)
})

test('the upper handrail bracket has a continuous post back to the north wall',()=>{
  const {solid}=built()
  for (let i=0; i<=40; i++)
    expect(solid(-55.71625,-2.815+.02125*i,283)).toBe(true)
  for (let j=0; j<=8; j++)
    expect(solid(-55.71625,-2.17,283+.01*j)).toBe(true)
})

test('only the enclosure lid reaches the flat roof elevation',()=>{
  const {boxes}=built()
  const faces=boxes.filter(([,y,z,,h])=>z<281.05 && Math.abs(y+h*.5-2.35)<.003)
  expect(faces).toHaveLength(1)
  expect(faces[0][3]).toBeGreaterThan(6.6)
})
