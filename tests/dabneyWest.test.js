import { expect, test } from 'vitest'
import { historicFront } from '../src/world/dabney/historicFronts'
import { createContacts } from '../src/gameplay/contacts'
import { isBulb } from '../src/engine/lighting'
import { stepIndex } from '../src/gameplay/stairs'
import { facade } from '../src/world/kit/campus'
import data from '../public/data/campus.json'

const { p } = data.buildings.find(o => o.code === '040')
const grade = .38

function front(start = 3) {
  const [[x,z], [X,Z]] = p.slice(start,start+2)
  const yaw = Math.atan2(z - Z, X - x)
  const { pt } = facade(null, (x+X)/2, grade, (z+Z)/2, yaw)
  const contacts = createContacts(), steps = stepIndex(), boxes = [], posts = [], faces = []
  const local = (a,b) => {
    const u = a - (x+X)/2, v = b - (z+Z)/2
    return { across:u*Math.cos(yaw)-v*Math.sin(yaw), out:u*Math.sin(yaw)+v*Math.cos(yaw) }
  }
  const batch = {
    box(a,y,b,w,h,d,c,angle,roll,pitch) { boxes.push({...local(a,b),y:y-grade,w,h,d,c,angle,roll,pitch}) },
    cyl(a,y,b,r,h) { posts.push({ ...local(a,b), top:y+h/2-grade, foot:y-h/2-grade, r }) },
    quad(a,b,c,d,color) {
      faces.push({color,points:[a,b,c,d].map(([x,y,z])=>({...local(x,z),y:y-grade}))})
    },
    tread:steps.add, contacts,
  }
  historicFront(batch, { code:'040', base:grade, h:10.5 }, x,z,X,Z, () => grade)
  const blocked = (u,depth,y,radius=.06) => {
    const [a,h,b] = pt(u,y,depth)
    return contacts.hits(a,b,radius,h,h+.01)
  }
  const tread = (u,d) => {
    const [a,,b] = pt(u,0,d)
    return steps.height(a,b,grade) - grade
  }
  return {posts,boxes,faces,blocked,tread}
}

test('the level lounge wall at edge 0 has no rails (the two flights are on the returns)',()=>{
  const {posts,tread}=front(0)
  expect(posts).toEqual([])
  for(const out of [.94,1.46,1.82,2.18,2.54]) expect(tread(0,out)).toBe(0)
})

test.each([3,1])('posts at Dabney edge %i sit on their own treads and meet the grips', (edge) => {
  const { posts,boxes,tread } = front(edge)
  const rail = posts.filter(p=>p.r<.04 && Math.abs(p.across)>1 && p.out>.8)
  expect(rail).toHaveLength(4)
  for(const { across:u,out:r,foot,top } of rail) {
    expect(foot).toBeCloseTo(tread(u,r),3)
    const shoe=boxes.find(b=>Math.abs(b.across-u)<.01 && b.h<.03 && Math.abs(b.out-r)<.01)
    for(const end of [shoe.out-shoe.d/2,shoe.out+shoe.d/2])
      expect(foot).toBeCloseTo(tread(u,end),3)
    const grips = boxes.filter(b=>Math.abs(b.across-u)<.005 && b.h<.06 && b.d>.17)
    expect(grips.some(b=>{
      const dx = r-b.out
      return Math.abs(dx) <= .5*b.d*Math.cos(b.pitch||0)+.01 &&
        Math.abs(b.y-dx*Math.tan(b.pitch||0)-top) < .015
    })).toBe(true)
  }
})

test('Dabney west side walls and both handrails stop wheels, leaving the landing open', () => {
  const { blocked,tread } = front()
  for (const s of [-1,1]) {
    for (const r of [1.06,1.6,2.2,2.32]) {
      expect(blocked(s*1.2,r,tread(0,r)+.71)).toBe(true)
      expect(blocked(s*2.57,r,.69)).toBe(true)
      expect(blocked(s*1.2,r,2.1)).toBe(false)
    }
    for(const r of [.82,1.34,2,2.71,3]) expect(blocked(s*.55,r,1.4)).toBe(false)
  }
})

test('the west doors sit behind two folded screens with an open transom and overhead inscription', () => {
  const { boxes,blocked } = front()
  for (const s of [-1,1]) {
    const screen = boxes.filter(b => s*b.across > .94 && s*b.across < 1.12 && b.h>1.9 && b.h<3 && b.w<.04)
    expect(screen.length).toBeGreaterThanOrEqual(5)
    expect(Math.max(...screen.map(b=>b.out))-Math.min(...screen.map(b=>b.out))).toBeGreaterThan(.55)
    const pull=boxes.find(b=>s*b.across>0 && b.c==='#c39d58')
    expect(pull.out).toBeLessThan(.31)
    expect(blocked(s*1.07,.65,1.15)).toBe(true)
  }
  expect(blocked(0,.65,3.34)).toBe(false)
  expect(blocked(0,.65,4)).toBe(true)
})

test('the arched glass stays visible through the stone reveal', () => {
  const { boxes,faces } = front()
  for(const across of [.126,.44,-.175]) {
    const glass = faces.find(({color,points:[a,b,c]}) => {
      if(color !== '#1d272a' || across < c.across || across > b.across) return false
      const f = (across-b.across)/(c.across-b.across)
      return a.y<3.46 && b.y+(c.y-b.y)*f>3.46
    })
    expect(glass).toBeDefined()
    const covering = boxes.filter(b => !b.roll && Math.abs(b.across-across)<b.w/2 &&
      Math.abs(b.y-3.46)<b.h/2 && b.out+b.d/2>glass.points[0].out)
    expect(covering).toEqual([])
  }
})

test('the recessed west pair has a light on each jamb after dark', () => {
  const { boxes } = front()
  expect(boxes.filter(b=>Math.abs(b.across)>1.5 && isBulb(b.c))).toHaveLength(2)
})

test('the pulls attach to the timber and the two upper posts stand clear of masonry', () => {
  const { boxes,posts } = front()
  const pulls=boxes.filter(b=>b.c==='#c39d58')
  expect(pulls).toHaveLength(2)
  for(const a of pulls)
    expect(boxes.some(b => b.w>.8 && b.w<1 && Math.abs(b.across-a.across)<b.w/2 &&
      Math.abs(b.y-a.y)<b.h/2 && b.out+b.d/2 >= a.out-a.d/2)).toBe(true)
  for(const {across,out,r} of posts.filter(p=>p.r<.04 && p.out<1.28))
    expect(boxes.some(b=>Math.abs(across-b.across)<b.w/2 && b.h>.32 &&
      Math.abs(b.y-1.33)<b.h/2 && b.out+b.d/2>=out-r)).toBe(false)
})

test('nobody on foot can bring the lens into the caps of the west door cheeks', () => {
  const { boxes,blocked } = front()
  const caps = boxes.filter(b => b.c === '#aa9f8f')
  expect(caps).toHaveLength(6)
  // A corner of the near plane reaches .33 m from the eye, and the upper
  // cap stands at eye height. A walker's body is .22 m wide of centre.
  for (const cap of caps)
    for (const side of [-1,1])
      for (const out of [cap.out-cap.d/2+.05, cap.out, cap.out+cap.d/2-.05])
        expect(blocked(cap.across+side*(cap.w/2+.33), out, .5, .22),
          [cap.across,out,side].map(v => v.toFixed(2)).join()).toBe(true)
  // The way up between each handrail and its cheek stays open.
  for (const s of [-1,1])
    for (const out of [.82,1.34,2,2.71,3]) {
      expect(blocked(s*.55, out, 1.4, .22)).toBe(false)
      if (out > 1.5 && out < 2.3) expect(blocked(s*1.7, out, 1.4, .22)).toBe(false)
    }
})
