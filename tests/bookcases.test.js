import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { RepeatWrapping } from 'three'
import { stacks } from '../src/interiors/historicRooms'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(()=>vi.unstubAllGlobals())

test('free ends of a bookcase have a timber upright on each side',()=>{
  const kit=roomKit(26), ends=[], fronts=[], ledges=[]
  const fixture=kit.fixture
  kit.fixture=(...args)=>{
    const f=fixture(...args)
    return {...f,box(x,y,z,w,h,d,...rest) {
      if (w<.08 && h>4.5) {
        ends.push(x)
        fronts.push(z+d/2)
      }
      if (w===8 && h<.05) ledges.push(z+d/2)
      f.box(x,y,z,w,h,d,...rest)
    }}
  }
  stacks(kit,12,true)(0,0,0,8)
  expect(ends).toHaveLength(9)
  expect(Math.min(...ends)).toBeLessThan(-3.97)
  expect(Math.max(...ends)).toBeGreaterThan(3.97)
  expect(ledges).toHaveLength(13)
  expect(Math.min(...fronts)-Math.max(...ledges)).toBeGreaterThan(.002)
  kit.dispose()
})

test('the Gates Annex shelves draw one face per run and release a single shared map',()=>{
  const kit=roomKit(26), run=stacks(kit,12,true)
  run(0,-4.96,0,8)
  run(-3.87,0,Math.PI/2,9)
  run(3.87,-3.26,-Math.PI/2,3)
  const panels=kit.assembly.children
  expect(panels).toHaveLength(3)
  const map=panels[0].material.map
  expect(map.wrapS).toBe(RepeatWrapping)
  expect(map.image.width).toBe(3*384)
  for (const {geometry,material} of panels) {
    expect(material.map).toBe(map)
    const uv=geometry.attributes.uv
    const u=Array.from({length:uv.count},(_,i)=>uv.getX(i))
    expect(Math.min(...u)).toBe(0)
    expect(Math.max(...u)).toBeCloseTo(geometry.parameters.width/3)
  }
  expect(kit.blocked(-3.8,3)).toBe(true)
  expect(kit.blocked(0,0)).toBe(false)
  const released=vi.fn()
  map.addEventListener('dispose',released)
  kit.dispose()
  expect(released).toHaveBeenCalledTimes(1)
})
