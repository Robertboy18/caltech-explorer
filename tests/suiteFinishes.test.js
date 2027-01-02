import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
import { roomKit } from '../src/interiors/roomKit'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

test.each([3,5,6,7,8])('level %i uses the appropriate floor in both lighting states', level => {
  const room = campusRoom('014',level)
  try {
    const mirror = room.scene.children.find(o=>o.material?.uniforms?.slab)
    expect(mirror).toBeDefined()
    for (const day of [0, 1]) {
      room.light(day,false)
      expect(mirror.visible).toBe(level === 3)
      room.light(day,true)
      expect(mirror.visible).toBe(false)
    }
  } finally { room.dispose() }
})

test.each([5,6,7,8])('suite %i has shaded lounge glazing and the lowered service ceiling', level => {
  const [, w,d,h,build] = bechtelSpaces[level]
  const kit = {...roomKit(14), w, d, h, code:'014', dayPanes:[]}
  const boxes=[], lights=[]
  const box=kit.box, drum=kit.drum
  kit.box=(...p)=>{ boxes.push(p); box(...p) }
  kit.drum=(...p)=>{ if(p[7]==='light') lights.push(p); drum(...p) }
  const parts=kit.fixture
  kit.fixture=(...args)=>{
    const f=parts(...args)
    const local=f.box
    f.box=(...p)=>{ boxes.push(p); local(...p) }
    return f
  }
  try {
    build(kit)
    const pane=kit.dayPanes.find(m=>m.geometry.parameters.width>2.3)
    const H=pane.geometry.parameters.height
    expect(H).toBeGreaterThan(1.92)
    expect(pane.position.y+H/2).toBeCloseTo(h-.06)
    expect(boxes.filter(([,y,,W,H])=>y>2&&y<2.76&&H<.04&&W>2.3)).toHaveLength(4)
    const latches=boxes.filter(([,y,,w])=>y>1.6&&y<1.8&&w===.146)
    expect(latches).toHaveLength(2)
    if (level === 6 || level === 7) {
      // Scale the lounge lights from the adjacent bedroom bays on each plan.
      const [width, count, center] = level === 6 ? [2.84, 3, 2.52] : [3.93, 4, 0]
      expect(pane.geometry.parameters.width).toBeCloseTo(width)
      expect(pane.position.x).toBeCloseTo(center)
      const uprights = boxes.filter(([,,,w,h,d]) => w < .18 && Math.abs(h-H) < .01 && d === .096)
      expect(uprights).toHaveLength(count+1)
      uprights.forEach(([x],i) => expect(x).toBeCloseTo((i/count-.5)*width))
      if (level === 7) {
        expect(uprights[2][3]).toBeGreaterThan(uprights[1][3])
        expect(latches[0][0]).toBeCloseTo(-width/8)
        expect(latches[1][0]).toBeCloseTo(width*3/8)
      }
    }
    for (const [x,y,z,,h,d] of latches) {
      const rail=boxes.find(([u,v,,,height])=>x===u && v>1.7 && height===.084)
      expect(rail).toBeDefined()
      expect(Math.abs(rail[1]-y)).toBeLessThan((rail[4]+h)/2)
      expect(Math.abs(rail[2]-z)).toBeLessThan((rail[5]+d)/2)
    }
    const deck=boxes.find(([,y,,W,H])=>y+H/2>h-.02&&y<h-.05&&W>2.9&&H<.5)
    expect(deck).toBeDefined()
    const low=deck[1]-deck[4]/2
    expect(low).toBeGreaterThan(2.44)
    const recessed=lights.filter(([,y])=>y<low)
    expect(recessed.length).toBeGreaterThanOrEqual(4)
    expect(boxes.filter(([,y,,W,H,D])=>y>h-.045 && H<.08 && W>2.93 && D>3)).toHaveLength(1)
    const windowLights=lights.filter(([,y])=>y>h-.06)
    expect(windowLights).toHaveLength(2)
    for (const [x,y,z,W,H] of windowLights) {
      expect(y-H/2).toBeLessThan(h-.02)
      expect(y+H/2).toBeGreaterThanOrEqual(h-.02)
      expect(z-W/2).toBeGreaterThan(-d)
      expect(z+W/2).toBeLessThan(deck[2]-deck[5]/2)
    }
    for(const [x,y,z,W,H] of recessed) {
      expect(y-H/2).toBeLessThan(low)
      expect(y+H/2).toBeGreaterThanOrEqual(low-.001)
      expect(Math.abs(x-deck[0])+W/2).toBeLessThan(deck[3]/2)
      expect(Math.abs(z-deck[2])+W/2).toBeLessThan(deck[5]/2)
    }
  } finally { kit.dispose() }
})

test.each([5,6,7,8])('suite %i shares a sky with distinct bedroom and lounge views', level => {
  const [,w,d,h,build] = bechtelSpaces[level]
  const kit = {...roomKit(14), w,d,h, code:'014', dayPanes:[]}
  try {
    build(kit)
    const { dayPanes } = kit
    expect(new Set(dayPanes.map(p=>p.material.map)).size).toBe(1)
    const views = new Set()
    for (const p of dayPanes) {
      const tex=p.material.map.image
      expect(tex.width*tex.height).toBeLessThanOrEqual(768*320)
      const {width,height}=p.geometry.parameters, uv=p.geometry.attributes.uv
      expect(uv.getX(0)).toBeGreaterThanOrEqual(0)
      expect(uv.getX(1)).toBeLessThanOrEqual(1)
      const aspect = tex.width*(uv.getX(1)-uv.getX(0)) / (tex.height*(uv.getY(0)-uv.getY(2)))
      expect(aspect).toBeCloseTo(width/height,3)
      views.add(uv.getX(0).toFixed(3))
    }
    expect(views.size).toBe(dayPanes.length)
  } finally { kit.dispose() }
})

test('the suite floor breaks up the carpet with contrasting woven bands at consistent scale', async () => {
  const {suiteCarpet} = await import('../src/world/bechtel/suiteFinishes')
  const bands = []
  const canvas = {fillRect(x,z,w,h) { if(h < 0.05) bands.push([w,h,this.fillStyle]) }}
  suiteCarpet(canvas,{w:2,d:1,random:()=>0.5})
  expect(bands.some(([w,h])=>w>0.6 && h<0.03)).toBe(true)
  expect(new Set(bands.map(([, ,color])=>color)).size).toBeGreaterThan(2)
})
