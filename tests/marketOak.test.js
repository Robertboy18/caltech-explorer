import { beforeEach, afterEach, test, expect, vi } from 'vitest'
import { interior } from '../src/interiors/interiors'
import { indoorBlock } from '../rooms/playfield'
import { liveEdge } from '../src/world/hameetman/marketFurniture'
import { marketSlab } from '../src/world/hameetman/marketLight'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(()=>vi.unstubAllGlobals())

test('the two bark edges, grain and sunlight run the full 24 feet',()=>{
  let calls=0
  const top=liveEdge(()=>{ calls++;return .5 })
  try {
    top.computeBoundingBox()
    const {min,max}=top.boundingBox
    expect(max.z-min.z).toBeCloseTo(24*.3048,5)
    expect((min.z+max.z)/2).toBeCloseTo(0)
    const uv=top.attributes.uv
    const repeat=Math.max(...Array.from({length:uv.count},(_,i)=>uv.getY(i)))
    expect((max.z-min.z)/repeat).toBeCloseTo(2.11)
    expect(calls).toBe(128)
    expect(marketSlab.functions).toContain('3.6576')
  } finally { top.dispose() }
})

test('both ends of the oak block feet in solo and shared rooms',()=>{
  const r=interior({code:'051',base:-1.36})
  try {
    for (const [x,z,blocked] of [[-1.94,3.65,true],[-1.94,-3.52,true],[-1.94,-4.01,false],[-1.94,4.26,false]]) {
      expect(r.blocked(x,z),[x,z].join()).toBe(blocked)
      expect(indoorBlock('051',x,z),[x,z].join()).toBe(blocked)
    }
  } finally { r.dispose() }
})

test('the tabletop leaves a crossing at each end, between rounds and past every chair',()=>{
  const r=interior({code:'051',base:-1.36})
  try {
    for(const z of [4.26,-3.99,-6.39,-8.86]) {
      for (let i=0;i<=72;i++){
        const x=-i*.04
        expect(r.blocked(x,z),[x,z].join()).toBe(false)
      }
    }
    for(let i=0;i<9;i++){
      const x=-.57,z=-2.67+i*.69
      expect(r.blocked(x,z)).toBe(false)
      const [action,take,chair]=r.cafe.action({x,z},0)
      expect(action).toBe('Sit down')
      expect(chair.z).toBeCloseTo(z)
      take()
      const [leave,stand]=r.cafe.action({x,z},1000)
      expect(leave).toBe('Stand up')
      stand()
    }
    for(let z=4.48;z> -14;z-=.05) expect(r.blocked(0,z)).toBe(false)
  } finally { r.dispose() }
})

test('the edges of rotated café chairs leave the same passages in shared rooms',()=>{
  const r=interior({code:'051',base:-1.36})
  try {
    for(const [x,z] of [[-.2325,-7.58],[-.31,-7.58],[-2.96,-5.723],[-2.96,-7.95]]){
      expect(r.blocked(x,z),[x,z].join()).toBe(false)
      expect(indoorBlock('051',x,z),[x,z].join()).toBe(false)
    }
    // Exclude smaller gaps anywhere on this floor, independent of the bake grid.
    for(let i=0;i<360;i++) for(let j=0;j<668;j++){
      const x=-2.99+i*.04,z=5.11-j*.04
      if(indoorBlock('051',x,z)&&!r.blocked(x,z))
        throw Error(`The multiplayer grid blocks the café aisle at ${x},${z}`)
    }
  } finally { r.dispose() }
})

test('the north wall has no zero-width slot behind the fittings',()=>{
  const r=interior({code:'051',base:-1.36})
  try {
    for(const z of [5.109,5.11,5.111]) expect(r.blocked(11.2,z)).toBe(true)
    expect(r.blocked(0,4.98)).toBe(false)
  } finally { r.dispose() }
})
