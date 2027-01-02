import { test, expect } from 'vitest'
import { roomMasks } from '../scripts/room-masks.mjs'

function get(bits, x, z) {
  const i=Math.floor((x+32)*4)+256*Math.floor((z+32)*4)
  return !!(bits[i>>3] & 1 << (i&7))
}
test('an aisle skimming the back of a chair is walkable but never a designated arrival', () => {
  const { cells, landings }=roomMasks((x,z)=>
    x<-.99 || z<-1 || z>1 || x>1 || (x<-.03 && x>-.96 && Math.abs(z)<.5))
  expect(get(cells,-.98,.2)).toBe(false)
  expect(get(landings,-.98,.2)).toBe(false)
  expect(get(cells,-.42,.2)).toBe(true)
  expect(get(landings,-.42,.2)).toBe(false)
  expect(get(cells,.31,.21)).toBe(false)
  expect(get(landings,.31,.21)).toBe(true)
})
test('a clear centre behind a diagonal fixture stays at the walking player’s discretion',()=>{
  const { cells,landings }=roomMasks((x,z)=>
    Math.abs(x)>2 || Math.abs(z)>2 || Math.abs(x-z)>.046 || Math.abs(x+z-.25)>.046)
  expect(get(cells,.125,.125)).toBe(false)
  expect(get(landings,.125,.125)).toBe(false)
})
test('corners alone do not certify a clear landing',()=>{
  const { cells,landings }=roomMasks((x,z)=>
    Math.abs(x)>1 || Math.abs(z)>1 || Math.hypot(x-.125,z-.125)<.1)
  expect(get(cells,.015,.015)).toBe(false)
  expect(get(landings,.015,.015)).toBe(false)
})

test('sealed partitions and exit triggers are excluded from server-chosen positions',()=>{
  const wall=(x,z)=>Math.abs(x)>2 || Math.abs(z)>2 || Math.abs(x)<.23
  const {landings}=roomMasks(wall,{spawn:{x:-1,z:0},exitTo:({z})=>z>1})
  expect(get(landings,-1.5,.2)).toBe(true)
  expect(get(landings,1.5,.2)).toBe(false)
  expect(get(landings,-1.5,1.2)).toBe(false)
})

test('a visible corner anywhere on the packed grid disqualifies a substitute arrival', () => {
  const inside = (x,z) => Math.abs(x) <= 1 && Math.abs(z) <= 1
  // Each 25 cm square has 625 representable positions. These miss
  // the centre, the corners and all four side midpoints.
  const chair = (x,z) => Math.abs(x+.69)+Math.abs(z+.24)<.019
  const post = (x,z) => x===.24 && z===.17
  const room = { spawn:{x:0,z:0}, exitTo:({x,z})=> x === -.21 && z === .03 }
  const { cells, landings }=roomMasks((x,z)=> !inside(x,z) || chair(x,z) || post(x,z),room)
  for (const [x,z] of [[-.69,-.24],[.24,.17],[-.21,.03]]) {
    expect(get(cells,x,z)).toBe(false)
    expect(get(landings,x,z)).toBe(false)
  }
  expect(get(landings,.25,.17)).toBe(true)
})
