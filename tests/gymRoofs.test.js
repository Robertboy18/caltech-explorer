import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { gymRoof } from '../src/aquatics'
import { placeBuilding } from '../src/foundations'
import { occupied } from '../src/geo'
import { equipment } from '../src/roofs'
import { grid } from './terrainFixture'

function model(code) {
  const o = { ...data.buildings.find(b => b.code === code) }
  placeBuilding(o, grid.elevation)
  const boxes = [], faces = []
  const b = {
    box: (...args) => boxes.push(args),
    quad: (a,b,c,d) => faces.push([a,b,c,d]),
    cyl() {},
  }
  if (code === '001' || code === '003') gymRoof(b, o)
  else equipment(b, o)
  const top = Math.max(...boxes.map(([,y,,w,h,,,,tilt=0]) =>
    y + (h*Math.cos(tilt) + w*Math.abs(Math.sin(tilt)))/2))
  return { o, faces, boxes, top }
}

test('the rounded gym rises above Brown’s low wing, with a separate flat roof at Braun', () => {
  const { o, faces, top } = model('001')
  expect(o.h).toBeCloseTo(3.36)
  expect(Math.max(...faces.flat().map(p => p[1])) - o.base).toBeCloseTo(10.73)
  expect(top - o.base).toBeGreaterThan(12)
  expect(top).toBeLessThan(o.top)
  // Fly over the flat wing at 5 m, then clear the small raised square
  // before approaching the taller barrel.
  expect(occupied([o], -111, 433, o.base+5)).toBeUndefined()
  expect(occupied([o], -96, 433, o.base+5)).toBe(o)
  expect(occupied([o], -96, 433, o.base+6)).toBeUndefined()
  expect(occupied([o], -60, 433, o.base+10)).toBe(o)
  const braun = model('003')
  expect(braun.o.h).toBeCloseTo(9.1)
  expect(braun.top).toBeLessThan(braun.o.top)
})

test.each([
  ['066',12.5,260,-202,281,-202],
  ['123',14.65,-273.5,-242,-301,-242],
  ['124',12.84,-280,-95,-300,-95],
])('%s panels reach the surveyed height without covering the ramp or open deck', (code, target, x,z,X,Z) => {
  const { o, boxes, top } = model(code)
  const panels = boxes.filter(([,,,w,,d]) => w>2 && d>2)
  const heights = panels.map(p => p[1]-o.base).sort((a,b)=>a-b)
  expect(Math.abs(heights[Math.floor(heights.length/2)]-target)).toBeLessThan(.15)
  const covered = (a,b) => panels.some(([cx,,cz,w,,d]) =>
    Math.abs(a-cx)<w/2 && Math.abs(b-cz)<d/2)
  expect(covered(x,z)).toBe(true)
  expect(covered(X,Z)).toBe(false)
  expect(top).toBeLessThan(o.top)
})

test('Wilson South stops at the edge of its low driveway', () => {
  const { o } = model('124')
  expect(!!occupied([o],-290,-60)).toBe(true)
  expect(!!occupied([o],-290,-50)).toBe(false)
})
