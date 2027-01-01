import { expect, test } from 'vitest'
import { fields, fieldBarrier, pitches } from '../src/world/athletics/fields'
import { Batch } from '../src/engine/build'
import { grid } from './terrainFixture'

const ground=grid.elevation

test('the backstop covers the south-west dogleg above the pavement, including in flight', () => {
  for(const [x,z] of [
    [-202.26,375.1],[-202.26,379.21],[-200.76,380.79],
    [-198,383.42],[-195.12,386.41],[-189.91,386.39],[-180,386.36],
  ]) {
    expect(fieldBarrier(x,z)).toBe(true)
    expect(fieldBarrier(x,z,8.7)).toBe(true)
    expect(fieldBarrier(x,z,9.23)).toBe(false)
  }
  expect(fieldBarrier(-202.38,365.68,5.14)).toBe(true)
  expect(fieldBarrier(-202.38,365.68,6.25)).toBe(false)
})

test('the old fence through the diamond and the outside aisles stay open to bikes', () => {
  for (const [x,z] of [
    [-194.75,384],[-191.55,384],[-182,384],[-200,377.25],
    [-203.56,375.06],[-197.92,384.93],[-191.63,387.71],
    [-185.78,394.11],[-191,390.15],[-202,334],[-157,389],
  ]) expect(fieldBarrier(x,z,0,.51)).toBe(false)
  // Both soccer stripes and the approaches to the four goals are unaltered.
  for(const [x,z,angle,length,width] of pitches)
    for(const end of [-length/2,length/2]) {
      for (const advance of [-1,0,1]) {
        const u=end+Math.sign(end)*advance
        expect(fieldBarrier(x+u*Math.cos(angle),z+u*Math.sin(angle),0,.51)).toBe(false)
      }
      for(const side of [-width/2,width/2])
        expect(fieldBarrier(x+end*Math.cos(angle)-side*Math.sin(angle),
          z+end*Math.sin(angle)+side*Math.cos(angle),0,.51)).toBe(false)
    }
})

test('the backstop plinth stops feet at its outside edge without fattening the wire', () => {
  for (const sign of [-1,1]) {
    for (const radius of [.24,.51]){
      const z=386.38+sign*(radius+.09)
      expect(fieldBarrier(-190,z,.05,radius)).toBe(true)
      expect(fieldBarrier(-190,z,.48,radius)).toBe(false)
      expect(fieldBarrier(-190,z+sign*.07,0,radius)).toBe(false)
    }
  }
})

test('high backstop panels share endpoints with blocking rails and use fine gauge wire', () => {
  const b=new Batch(), panels=[]
  fields(b,ground,(x,z,X,Z,low,hi,H,density)=>{
    if (hi>8 && x< -177 && z>366) panels.push({x,z,X,Z,low,hi,H,density})
  })
  expect(panels.length).toBeGreaterThan(9)
  for (const [i,p] of panels.entries()){
    expect(p.density).toBeGreaterThanOrEqual(10)
    expect(p.hi).toBeGreaterThan(8.7)
    expect(p.H).toBe(p.hi)
    expect(p.low).toBeLessThan(.22)
    expect(Math.hypot(p.X-p.x,p.Z-p.z)).toBeLessThan(3.91)
    if(i) expect([panels[i-1].X,panels[i-1].Z]).toEqual([p.x,p.z])
    expect(fieldBarrier((p.x+p.X)/2,(p.z+p.Z)/2,p.hi-.07)).toBe(true)
  }
})
