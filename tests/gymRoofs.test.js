import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { gymRoof } from '../src/world/athletics/aquatics'
import { placeBuilding } from '../src/world/kit/foundations'
import { occupied, roofAt } from '../src/gameplay/geo'
import { equipment } from '../src/world/kit/roofs'
import { grid } from './terrainFixture'

function model(code) {
  const o = { ...data.buildings.find(b => b.code === code) }
  placeBuilding(o, grid.elevation)
  const boxes = [], faces = []
  const b = {
    box: (...args) => boxes.push(args),
    quad: (a,b,c,d) => faces.push([a,b,c,d]),
    vertex: (x,y,z) => faces.push([[x,y,z]]),
    cyl() {},
  }
  if (code === '001' || code === '003') gymRoof(b, o)
  else equipment(b, o)
  const top = Math.max(
    ...boxes.map(([, y, , w, h, d, , , roll = 0, pitch = 0]) => {
      const span = h * Math.abs(Math.cos(roll)) + w * Math.abs(Math.sin(roll))
      return y + (span * Math.abs(Math.cos(pitch)) + d * Math.abs(Math.sin(pitch))) / 2
    }),
  )
  return { o, faces, boxes, top }
}

test('clear the low service roof from the track and keep the gym behind it solid', () => {
  const { o, faces } = model('003')
  for (const [x, z] of [
    [-176, 450],
    [-174, 447],
    [-170, 449],
    [-172.9, 445.4],
  ]) {
    const top = roofAt(o, x, z)
    expect(top - o.base).toBeGreaterThan(2.4)
    expect(top - o.base).toBeLessThan(3.3)
    expect(occupied([o], x, z, top - 0.1)).toBe(o)
    expect(occupied([o], x, z, top + 0.7)).toBeUndefined()
  }
  expect(occupied([o], -174, 445.9, o.base + 6)).toBe(o)
  expect(occupied([o], -191, 447, o.base + 6)).toBe(o)
  // No two-storey panels over the low wing on the pool side.
  const edge = faces.flat().filter(([x, , z]) => x > -179 && z > 448.1)
  expect(edge.length).toBeGreaterThan(8)
  for (const [x, y, z] of edge) expect(y).toBeLessThanOrEqual(roofAt(o, x, z) + 0.01)
})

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

test('the three Braun roof slopes carry the short and full rows from the aerial survey', () => {
  const { boxes, top, o } = model('003')
  const panels = boxes.filter(([, , , w, , , color]) => color === '#304757' && w > 7)
  const north = panels.filter(([, , z]) => z < 422)
  expect(north).toHaveLength(10)
  expect(north[0][1]).toBeCloseTo(5.38, 1)
  expect(north[4][3]).toBeLessThan(10)
  expect(north[8][3]).toBeGreaterThan(23)
  expect(north.at(-1)[1]).toBeCloseTo(6.06, 1)
  for (const [x, , z, w] of panels) {
    expect(x - w / 2).toBeGreaterThan(z < 422 ? -227.6 : -230.91)
    expect(x + w / 2).toBeLessThan(-195.7)
  }
  expect(Math.max(...panels.map((a) => a[1]))).toBeGreaterThan(6.9)
  expect(top).toBeLessThan(o.top)
})
