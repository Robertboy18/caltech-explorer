import { expect, test } from 'vitest'
import { jorgensen } from '../src/world/jorgensen/jorgensen'
import { apronEdge, labGuardHit, rampAngle, rampMarker, rampLevel, rampCoords } from '../src/world/jorgensen/jorgensenPlan'
import { labSteps } from '../src/world/jorgensen/jorgensenRamp'

function approach() {
  const boxes = [], shrubs = [], stops = [], marks = [], mounds = []
  const batch = {
    steps: { shrubs, solids: { box() {}, circle: (...args) => stops.push(args) } },
    box: (x,y,z,w,h,d,c) => boxes.push({x,y,z,w,h,d,c}),
    quad: (a,b,c,d,ink) => marks.push({a,b,c,d,ink}),
    fine: (draw) => draw(),
    tread() {}, cyl() {},
    shape: (_,x,y,z,w,h,d,color)=>{ if (color==='#625c38') mounds.push({x,y,z,w,h,d}) },
  }
  labSteps(batch)
  jorgensen(batch,{quad() {}},{base:0},()=>-.53)
  return { boxes, shrubs, stops, marks, mounds }
}

test('the lab has four inset windows, with no silver jambs sticking out above the head', () => {
  const front = approach().boxes.filter(p=>Math.abs(p.z+33)<.12)
  const edges = front.filter(p=>p.h>2 && p.w>.1 && p.w<.18 &&
    Math.abs(p.x-131.78)<2.2 && p.y<1.6)
  expect(edges).toHaveLength(8)
  const caps = front.filter(p=>p.w>4.45 && p.y>2.8)
  expect(caps).toHaveLength(1)
  for (const jamb of front.filter(p=>Math.abs(Math.abs(p.x-131.78)-2.24)<.01 && p.h>3)) {
    expect(jamb.y + jamb.h/2).toBeLessThanOrEqual(caps[0].y + caps[0].h/2)
  }
})

test('the approach arrow stands inside the curved bed and is solid on foot and in flight', () => {
  const { stops, boxes, marks } = approach()
  const post = stops.find(([x,z])=>x>133.65 && x<135 && z> -21 && z< -19)
  expect(post).toBeDefined()
  const [x,z,r,bottom,top] = post
  const plate = boxes.find(p=>Math.abs(p.x-x)<.05 && Math.abs(p.z-z)<.09 && p.w>.25)
  expect(plate.y+plate.h/2).toBeCloseTo(top,3)
  expect(marks.filter(({a})=>Math.abs(a[0]-x)<.2 && a[2]>plate.z && a[2]-plate.z<.1).length).toBeGreaterThan(10)
  expect(r).toBeGreaterThan(.04)
  expect(bottom).toBeLessThan(-.53)
  expect(labGuardHit(x,z,-.53,1,.17)).toBe(true)
  expect(labGuardHit(x,z,top+.01,2,.22)).toBe(false)
  expect(labGuardHit(apronEdge(z),z,-.53,1,.36)).toBe(false)
})

test('the rounded shrubs follow the flared east kerb and leave both ways up clear', () => {
  const { shrubs } = approach()
  const east = shrubs.filter(([x,,z])=>x>133 && x<135 && z< -19 && z> -29.3)
  expect(east.length).toBeGreaterThan(8)
  for (const [x,,z,h] of east) {
    expect(x - h*.65).toBeGreaterThan(apronEdge(z))
    expect(rampCoords(x,z)[1]).toBeGreaterThan(1+h*.65)
  }
  expect(shrubs.some(([x,,z])=>x<128 && z< -22 && z> -29)).toBe(true)
})

test('neither a kerb nor planting cuts across the west approach on path 1412', () => {
  const { boxes, shrubs } = approach()
  const kerbs = boxes.filter(p=>p.c==='#ccc4b5' && p.x<=128.2)
  expect(kerbs.length).toBeGreaterThan(5)
  // All of the 2.28 m spur on surfaces.js, including the inward turn.
  for(const p of kerbs) expect(p.z - p.d/2).toBeGreaterThan(-25.67)
  for(const [x,,z,,size=1] of shrubs.filter(([x])=>x<128.2)) {
    const r = .7*size
    expect(z-r).toBeGreaterThan(-25.67)
    expect(x+r).toBeLessThan(128)
  }
})

test('the inner leaf sprays leave gaps between mounds and cover the flower bases', () => {
  const { shrubs } = approach()
  for (const [x,,z,,width=1] of shrubs.filter(([x,,z])=>x>133 && x<134.4 && z< -19)) {
    // The instanced shrub geometry has a maximum radial reach of 0.70 times width.
    expect(x-.7*width).toBeGreaterThan(apronEdge(z)+.09)
  }
  expect(shrubs.filter(([x,,z,h])=>x>134.4 && x<138 && z< -21 &&
    z> -27 && h<.54).length).toBeGreaterThan(14)
})

test('flower stems start inside the opaque core under the transparent foliage', () => {
  const { marks, mounds } = approach()
  const stems = marks.filter(p=>p.ink==='#b8947e')
  expect(stems.length).toBeGreaterThan(100)
  // The largest sphere inside a unit regular icosahedron has radius .7946.
  for (const {a,b} of stems) for (const [u,v,t] of [a,b]) {
    expect(mounds.some(({x,y,z,w,h,d})=>
      Math.hypot((x-u)/Math.min(w,d),(v-y)/h,(z-t)/Math.min(w,d))<.79)).toBe(true)
  }
})

test('the pale cantilever soffit continues across the lintel to the door glass', () => {
  const { boxes } = approach()
  const panels = boxes.filter(({x,z,w,h,d,y})=> w>9 && h<.15 && y>4.46 && y<4.63 &&
    Math.abs(x-131.78)<.02 && Math.abs(z+32.1)<d/2)
  expect(panels.length).toBeGreaterThan(0)
  for(const { c } of panels) {
    const rgb = c.match(/[a-f\d]{2}/gi).map(n=>parseInt(n,16))
    expect(Math.max(...rgb)-Math.min(...rgb)).toBeLessThan(21)
  }
})

test.each([[134.32,-20.22,-.23,.74],[...rampMarker,rampAngle+Math.PI/2,rampLevel(10.48)+.91]])(
  'both edges of the panel at %d, %d block bodies only at the height of the sign', (x,z,angle,top) => {
    const {boxes} = approach()
    const plate=boxes.find(p=>Math.abs(p.x-x)<.08 && Math.abs(p.z-z)<.08 && Math.max(p.w,p.d)>.25)
    const contacts=[]
    labSteps({box(){},tread(){},steps:{solids:{circle(){},box:(...args)=>contacts.push(args)}}})
    expect(contacts.some(([a,b])=>Math.hypot(a-plate.x,b-plate.z)<.001)).toBe(true)
    for(const side of [-1,1]) {
      const near = (d,h,r=.22)=>labGuardHit(plate.x+side*d*Math.cos(angle),
        plate.z-side*d*Math.sin(angle),h,h+.15,r)
      // The ramp rail is just 1 cm from the inner probe. The .22 m
      // body should still hit it until the rail itself ends at .582 m.
      const besideRail = x===rampMarker[0] && side===1
      expect(near(.34,top-.1)).toBe(true)
      expect(near(.39,top-.1)).toBe(besideRail)
      expect(near(.34,top+.01)).toBe(besideRail)
      expect(near(.34,top+.06)).toBe(false)
      // Narrow probes resolve the plate independently on either side.
      expect(near(.171,top-.1,.04)).toBe(true)
      expect(near(.201,top-.1,.04)).toBe(false)
      expect(near(.171,top+.01,.04)).toBe(false)
    }
  },
)
