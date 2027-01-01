import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { hameetman } from '../src/world/hameetman/hameetman'
import { createContacts } from '../src/gameplay/contacts'
import { stepIndex } from '../src/gameplay/stairs'

const base = -1.36
const fixtures = [], steps = stepIndex()
const contacts = steps.contacts = createContacts()
const b = new Batch(steps, fixtures)
hameetman(b, {base})
const hits = (x,z,y) => [contacts,steps.solids].some(index=>index.hits(x,z,.001,base+y-.005,base+y+.005))

test('a flyer can clear low steps without crossing either rail',()=>{
  for(let i=0;i<22;i++){
    const x=126.37-i*.254, h=(i+1)*.192
    expect(hits(x,23.43,h+.91)).toBe(true)
    expect(hits(x,25.40,h+.91)).toBe(true)
    expect(hits(x,23.43,h+1.3),String(x)).toBe(false)
    expect(hits(x,24.53,h+.98)).toBe(false)
  }
})
test('the landing is clear below its canopy, which carries three downlights',()=>{
  for(const x of [118.12,119.62,121.12]) {
    expect(hits(x,23.3,7.6)).toBe(false)
    expect(hits(x,23.3,8.35)).toBe(true)
    expect(hits(x,23.3,8.8)).toBe(false)
    const here=fixtures.filter(([u,y,v])=>Math.hypot(u-x,y-base-8.238,v-23.3)<.024)
    expect(here).toHaveLength(1)
  }
})
test('a projecting glass frame blocks close flight at its jambs and sill only',()=>{
  const cases=[
    [133.57,30.275,6.48,4.42,2.68,.52,Math.PI/2],
    [133.57,39.275,6.48,4.42,2.68,.52,Math.PI/2],
    [133.57,48.275,6.48,2.08,2.68,.52,Math.PI/2],
    [139.26,67.88,7.36,1.81,4.12,.63,0],
    [144.6,53,7.23,1.81,3.93,.34,Math.PI],
    [149.1,63.8,7.26,3.2,2.47,.48,Math.PI/2],
  ]
  for(const [x,z,y,w,h,d,a] of cases){
    const probe=(u,v,r)=>hits(x+Math.sin(a)*r+Math.cos(a)*u,z+Math.cos(a)*r-Math.sin(a)*u,y+v)
    for(const s of [-1,1]) {
      expect(probe(s*(w/2-.024),0,d-.01),[x,z,s].join()).toBe(true)
      expect(probe(0,s*(h/2-.025),d-.01)).toBe(true)
      expect(probe(0,s*(h/2+.05),d-.01)).toBe(false)
    }
    expect(probe(0,0,.06)).toBe(true)
    expect(probe(0,0,d-.02)).toBe(false)
  }
})
