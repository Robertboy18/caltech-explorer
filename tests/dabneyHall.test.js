import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { dabney } from '../src/interiors/historicRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

function hall() {
  const k = { ...roomKit(40), w:5.15,d:9.4,h:8.2,dayPanes:[] }
  const blocks=[]
  const draw=k.box
  k.box = (x,y,z,w,h,d,c,finish,angle,pitch,roll) => {
    blocks.push({x,y,z,w,h,d,c,finish,roll})
    draw(x,y,z,w,h,d,c,finish,angle,pitch,roll)
  }
  dabney(k)
  k.finish(k.assembly,[])
  let triangles=0, draws=0
  k.assembly.traverse(o=>{
    if (!o.isMesh) return
    triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3 * (o.count ?? 1)
    draws++
  })
  return {blocks,k,draws,triangles}
}

test('the east gallery has diagonal infill, a paneled rear wall and a pair of doors above',()=>{
  const {blocks}=hall()
  const lattice=blocks.filter(b=>b.y>3.6 && b.z>6.8 && b.z<7.1 && Math.abs(b.roll)>.4)
  expect(lattice.length).toBeGreaterThanOrEqual(24)
  expect(blocks.filter(b=>b.z>9 && b.y>4 && b.h>1.6 && b.w<1.25)).toHaveLength(2)
  for(const side of [-1,1]) {
    expect(blocks.some(b=>b.z>9 && b.x*side>2 && b.h>2 && b.finish==='wood')).toBe(true)
  }
})

test('the timber panels meet at the same height on both returns',()=>{
  const {blocks}=hall()
  const timber=blocks.filter(b=>b.finish==='wood' && b.y<1.6 && b.h>2 && (b.d>10 || b.w>2))
  expect(timber).toHaveLength(6)
  for(const b of timber) expect(b.h/2+b.y).toBeCloseTo(2.58)
})

test('the chimney reaches the roof, with a hearth screen and a hanging on the right wall',()=>{
  const {blocks,k}=hall()
  expect(blocks.some(b=>b.z < -8.7 && b.y>4 && b.w>1 && b.h>3)).toBe(true)
  expect(blocks.filter(b=>b.z < -8.35 && b.y<.56 && b.h>.2 && b.w<.06).length).toBeGreaterThan(8)
  expect(k.assembly.children.some(m=>m.position.x>4.8 && m.position.y>3 &&
    m.geometry?.parameters?.width>2 && m.material?.map)).toBe(true)
})

test('the event chairs keep every seat and their dark pads, paired rests and a clear aisle',()=>{
  const {k,blocks,triangles,draws}=hall()
  expect(k.seats).toHaveLength(28)
  for(const seat of k.seats) {
    expect(k.blocked(seat.x,seat.z)).toBe(true)
    expect(blocks.filter(b=>Math.abs(b.x-seat.x)<.02 && Math.abs(b.z-seat.z)<.02 &&
      b.finish==='upholstery' && b.y<.5)).toHaveLength(1)
    const rests=blocks.filter(b=>Math.abs(b.z-seat.z)<.15 && Math.abs(b.x-seat.x)<.31 &&
      b.y>.58 && b.y<.71 && b.d>.24 && b.w<.06)
    expect(rests).toHaveLength(2)
    expect(rests[0].x-seat.x).toBeCloseTo(seat.x-rests[1].x)
  }
  for(let z=-7.9;z<8.8;z+=.1) expect(k.blocked(0,z)).toBe(false)
  // Baseline with plain window trim and armless seating.
  expect(triangles).toBeLessThan(16938)
  expect(draws).toBeLessThanOrEqual(13)
})

test('the hanging clears the roof, sconces and brackets',()=>{
  const {k,blocks}=hall()
  const cloth=k.assembly.children.find(m=>m.position.x>4.8 && m.position.y>3 && m.material?.map)
  const g=cloth.geometry.parameters
  const ceiling=k.h-1.42-(cloth.position.x-k.w/2)*Math.tan(.506)-.125/Math.cos(.506)
  expect(cloth.position.y+g.height/2).toBeLessThan(ceiling-.05)
  for(const b of blocks.filter(b=>b.x>3.79 && b.y>2.9 && b.d<.4)) {
    if (Math.abs(b.y-cloth.position.y)>g.height/2+b.h/2) continue
    expect(Math.abs(b.z-cloth.position.z)).toBeGreaterThan(g.width/2+b.d/2)
  }
})

test('each sconce has a wall fixing clear of the gallery slab',()=>{
  const {k,blocks}=hall()
  const fixings=blocks.filter(b=>b.x>4.8 && b.y>2.72 && b.y<3.4 && b.h>.3 && b.d<.31)
  expect(fixings.length).toBeGreaterThanOrEqual(4)
  for(const b of fixings) {
    expect(b.x+b.w/2).toBeGreaterThanOrEqual(k.w)
    expect(b.z+b.d/2).toBeLessThan(k.d-2.44)
  }
})
