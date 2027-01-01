import { expect, test } from 'vitest'
import { merkinGarden } from '../src/world/kerckhoff/merkinGarden'

// A gentle slope, so the contact has to span more than one ground height.
const ground = (x) => (x + 149) * 0.01
const shapes = [], shrubs = [], contacts = []
merkinGarden({
  shape(_, x, y, z, w, h, d) {
    shapes.push({ x, y, z, w, h, d })
  },
  steps: { shrubs },
  contacts: { box: (...args) => contacts.push(args) },
}, ground)
const tall = shrubs.filter(([, , , h]) => h === 1.2)
const low = shrubs.filter(([, , , h]) => h === 0.52)

test('a tall hedge and a low front hedge run west of the Merkin door', () => {
  expect(tall.length + low.length).toBe(shrubs.length)
  for (const [row, depth] of [[tall, 79.68], [low, 80.54]]) {
    expect(row.every(([, , z]) => z === depth)).toBe(true)
    expect(Math.min(...row.map(([x]) => x))).toBeCloseTo(-149)
    expect(Math.max(...row.map(([x]) => x))).toBeCloseTo(-133.4)
  }
})

test('only the tall clipped hedge is solid', () => {
  expect(contacts).toHaveLength(1)
  const [x, z, width, depth, yaw, bottom, top] = contacts[0]
  expect([z, yaw]).toEqual([79.68, 0])
  expect(x - width / 2).toBeLessThanOrEqual(-149)
  expect(x + width / 2).toBeGreaterThanOrEqual(-133.4)
  expect(z + depth / 2).toBeLessThan(80.54)
  expect(bottom).toBeLessThanOrEqual(ground(-149))
  expect(top).toBeCloseTo(ground(-133.4) + 1.2)
})

test('the logged opening east of -132 stays clear', () => {
  expect(shapes.length).toBeGreaterThan(0)
  expect(Math.max(...shapes.map((s) => s.x + s.w))).toBeLessThan(-132)
  const [x, , width] = contacts[0]
  expect(x + width / 2).toBeLessThan(-132)
})

test('the Merkin bench sits on brick, in front of the clipped return and clear of the stair',async()=>{
 const { merkinSeat }=await import('../src/world/kerckhoff/merkinGarden')
 const { entrySurfaces }=await import('../src/world/grounds/surfaces')
 const contacts=[],seats=[],hedges=[]
 merkinSeat({box(){},shape(){},bench:(...a)=>seats.push(a),contacts:{box:(...a)=>contacts.push(a)},steps:{shrubs:hedges}},ground)
 expect(seats).toHaveLength(1)
 const [[x,z,,w,d]]=seats
 const [[u,v,W,D]]=contacts
 expect(x-w/2).toBeGreaterThan(-129.12)
 expect(x+w/2).toBeLessThan(-126.65)
 expect(v+D/2).toBeLessThan(z-d/2-.25)
 expect(u-W/2).toBeGreaterThan(-129.08)
 expect(u-W/2).toBeLessThan(x)
 expect(hedges.length).toBeGreaterThan(5)
 const paving=[]
 const ctx=new Proxy({fillRect(a,b,c,e){paving.push([a,b,c,e,this.fillStyle])}},{get:(t,p)=>t[p]??(()=>{})})
 entrySurfaces(ctx)
 expect(paving.some(([a,b,c,e,color])=>a<=x-w/2 && a+c>=x+w/2 && b<=z-d/2 && b+e>=z+d/2 && color==='#b86854')).toBe(true)
})

test('the path behind the bench and tree bed stays clear between two solid edges', async () => {
  const { createContacts } = await import('../src/gameplay/contacts')
  const { merkinSeat } = await import('../src/world/kerckhoff/merkinGarden')
  const { northWell } = await import('../src/world/other/labCourt')
  const { staticBlock, arrivalBlock } = await import('../rooms/playfield')
  const contacts = createContacts()
  merkinSeat({box(){},shape(){},bench(){},contacts},ground)
  const [,c,r] = northWell
  for (const x of [-127.94, -126.11, -125.3, -123]) {
    // The reclined back of the bench reaches a little past the planter rim.
    const edge = x < -126.9 ? 80.695 : c-r-.155
    for (let z=79.85;z<=edge-.22;z+=.01) {
      expect(contacts.hits(x,z,.22,ground(x,z),ground(x,z)+1.86)).toBe(false)
      expect(staticBlock(x,z)).toBe(false)
    }
    for (const z of [79.42, 81]) {
      expect(staticBlock(x,z)).toBe(true)
      expect(arrivalBlock(x,z)).toBe(true)
    }
    expect(arrivalBlock(x,80.12)).toBe(false)
  }
  for(const x of [-130,-120]) expect(staticBlock(x,82.3)).toBe(false)
})
