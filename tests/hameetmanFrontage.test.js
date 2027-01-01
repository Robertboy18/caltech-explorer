import { test, expect } from 'vitest'
import { hameetman } from '../src/world/hameetman/hameetman'
import { marketDoor } from '../src/world/hameetman/marketDoor'

function facade() {
  const glass = [], boxes = [], contacts = []
  const box = (x,y,z,w,h,d,colour,angle = 0) => boxes.push({x,y,z,w,h,d,colour,angle})
  const b = {box, quad() {}, tread() {}, contacts:{box:(...args)=>contacts.push(args)}}
  hameetman(b, {base:0}, {quad:(a,b,c,d)=>glass.push([a,b,c,d])})
  return {glass, boxes, contacts}
}

test('the Olive Walk shop has a solid west return and a display behind the south panes', () => {
  const {glass,boxes} = facade()
  const front = glass.filter(q=>q.every(([, ,z])=>Math.abs(z-67.88)<.05))
  const edges = front.flat().map(([x])=>x)
  expect(Math.min(...edges)).toBeGreaterThan(122)
  expect(Math.min(...edges)).toBeLessThan(125)
  expect(Math.max(...edges)).toBeCloseTo(133.57,1)
  // Include the depth of the solid return. Its face must meet the glass.
  // The roof well also has a south wall at this plane, starting at y4.05.
  // Require exactly one return that covers the storefront at eye height.
  const returns = boxes.filter(b=>b.x<121 && Math.abs(b.z+b.d/2-67.88)<.04 &&
    b.w>6 && b.h>3.5 && b.y-b.h/2<1.65 && b.y+b.h/2>1.65)
  expect(returns).toHaveLength(1)
  const [wall] = returns
  expect(wall.y - wall.h/2).toBeLessThanOrEqual(0)
  expect(wall.y + wall.h/2).toBeCloseTo(4.05)
  expect(wall.x + wall.w/2).toBeCloseTo(Math.min(...edges),2)
  expect(wall.x - wall.w/2).toBeCloseTo(115.7,1)
  const obscured = boxes.filter(b=>b.z>67 && b.y>1 && b.y<3 && b.w>1 &&
    b.h>2 && b.x+b.w/2>125 && b.x-b.w/2<128)
  expect(obscured).toHaveLength(0)
  expect(boxes.some(b=>b.x>124 && b.x<127.7 && b.z>65 && b.z<67.8 && b.y>1 && b.h<.5)).toBe(true)
})

test('the patio entry has two supported exterior pulls and a button post outside the opening', () => {
  const {boxes, contacts} = facade()
  const pulls = boxes.filter(b=>b.x>133.67 && b.x<134 && Math.abs(b.z-51.34)<.3 &&
    b.y>1 && b.y<1.3 && b.h>.32 && b.h<.65)
  expect(pulls).toHaveLength(2)
  for (const pull of pulls) {
    const supports = boxes.filter(b=>Math.abs(b.z-pull.z)<.05 && b.h<.06 &&
      b.x+b.d/2>=pull.x-.026 && b.x-b.d/2<=133.6 && Math.abs(b.y-pull.y)<.31)
    expect(supports).toHaveLength(2)
  }
  expect(contacts.some(([x,z,w,d])=>x>133.65 && x<134.15 && z+d/2<50.3 && z>49 && w<.4)).toBe(true)
  expect(contacts.some(([x,z])=>Math.abs(x-marketDoor.x)<.01 && Math.abs(z-marketDoor.z)<.01)).toBe(true)
})

test('the patio exit and the storefront share one opening and rail section', async () => {
  const { patioGlass, patioRails } = await import('../src/world/hameetman/marketDoor')
  const { patioExit, marketExit } = await import('../src/gameplay/cafe')
  expect(patioGlass?.z).toBeCloseTo(patioExit.z, 2)
  const localZ = marketDoor.originZ - patioGlass.z
  expect(marketExit({ x: -2.9, z: localZ })).toBe(patioExit)
  const rails = []
  patioRails((u,y,w,h) => rails.push([u,y,w,h]))
  const front = facade().boxes
  for (const [u,y,w,h] of rails) {
    expect(front.some(b=>Math.abs(b.z - (patioGlass.z - u)) < .001 &&
      Math.abs(b.y-y) < .001 && b.w === w && b.h === h)).toBe(true)
  }
  expect(rails.filter(([,y,,h]) => y>1 && h>2)).toHaveLength(4)
  expect(rails.some(([u,,w]) => Math.abs(u)<w/2)).toBe(false)
})

test('the east doors and Jorgensen pulls use satin metal without concrete panel joints', async () => {
  const { isWindow, reflects } = await import('../src/materials/glazing')
  const { boxes } = facade()
  const rails = boxes.filter(b => b.x > 133.59 && b.x < 133.63 && b.z > 50.3 && b.z < 52.4 &&
    b.y > 1 && b.y < 1.11 && b.w > .9)
  expect(rails).toHaveLength(2)
  for (const colour of [...rails.map(b => b.colour), '#bbb9b1']) {
    expect(reflects(colour)).toBe(22)
    expect(isWindow(reflects(colour))).toBe(false)
  }
})
