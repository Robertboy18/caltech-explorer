import { expect, test, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { grid } from './terrainFixture'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach } from '../src/gameplay/benchReach'
import { gymPlaza } from '../src/world/braun/braunPlaza'
import { Object3D } from 'three'
import { leaningTrunk, oliveStems } from '../src/world/grounds/grove'
import { tennisBarrier } from '../src/world/athletics/tennis'
import { tennis } from '../src/world/athletics/courtModels'
import { goals } from '../src/world/athletics/fields'
import { athleticsWalk, plantCourtVerge } from '../src/world/athletics/athleticsWalk'

const ground = grid.elevation

function walk() {
  const contacts = createContacts(), seats = []
  const b = new Batch({ contacts, bench(x,z,y,w,d,yaw) {
    const seat = {x,z,y,w,d,yaw}
    contacts.box(x,z,w,d,yaw,y-.65,y+.05,seat)
    seats.push(seat)
  } },[])
  athleticsWalk(b,ground)
  return { contacts,seats,b }
}

test('the two paved bleacher bays face the courts, with a usable front row',()=>{
  const { seats, contacts } = walk()
  expect(seats.length).toBe(6)
  for (const seat of seats) {
    const { x,z,y,yaw } = seat
    expect(x).toBeLessThan(-35.2)
    expect(Math.min(Math.abs(z-260.75),Math.abs(z-335.53))).toBeLessThan(2.4)
    expect(y-ground(x,z)).toBeGreaterThan(.33)
    expect(y-ground(x,z)).toBeLessThan(.55)
    expect(yaw).toBe(Math.PI/2)
    const front = {x:-34.64,z}
    expect(benchInReach(seats,front,ground(front.x,z),1.65,()=>true)).toBe(seat)
    expect(contacts.hits(x,z,.2,y-.2,y+.16)).toBe(true)
    expect(contacts.hits(x-.9,z,.2,y-.1,y+.5)).toBe(true)
  }
})

test('both raised footboards are bracketed to the near supports',()=>{
  const b=new Batch({contacts:createContacts(),bench(){}},[])
  const boxes=vi.spyOn(b,'box')
  athleticsWalk(b,ground)
  for (const [x,z] of [[-35.43,260.76],[-35.58,335.48]]) for (const row of [1,2]) {
    const y=ground(x,z)+.431+.237*row-.281
    for (const offset of [-2.66,-.9,.9,2.66]) {
      const post=x-row*.52
      const bridge=boxes.mock.calls.some(([u,h,v,w,a,d])=>
        u-w/2<=post+.03 && u+w/2>=post+.18 && Math.abs(y-h)<a/2 && Math.abs(z+offset-v)<d/2)
      expect(bridge).toBe(true)
    }
  }
})

test('the two rows of low plants keep the verge crossings and seats clear',()=>{
  const b=new Batch({contacts:createContacts(),bench(){}},[])
  const blades=vi.spyOn(b,'vertex')
  athleticsWalk(b,ground)
  const counts = [0,0,0,0]
  for (const [x,y,z] of blades.mock.calls) {
    const group = z<252 ? Number(x>= -37.5) : z<275 ? 2 : 3
    if (y>ground(x,z)+.05) counts[group]++
    expect(y).toBeLessThan(ground(x,z)+.5)
    expect(y).toBeGreaterThan(ground(x,z)-.1)
    expect(x).toBeLessThan(-35.5)
    expect(x).toBeGreaterThan(-39.8)
    if (Math.abs(z-260.76)<4) expect(x).toBeLessThan(-38.3)
    expect(Math.abs(z-(275.77+(-34.65-x)*2.55/5.72))).toBeGreaterThan(1.08)
  }
  expect(Math.min(...counts)).toBeGreaterThan(60)
})

test('the north welcome and banners clear the walk, gates and west crossing',()=>{
  const { contacts, b } = walk()
  const blocked = (x,z) => contacts.hits(x,z,.43,ground(x,z)+.04,ground(x,z)+2) || tennisBarrier(x,z)
  expect(blocked(-36.75,216.18)).toBe(true)
  for (let z=211;z<364;z+=.1) expect(blocked(-34.64,z)).toBe(false)
  for (const z of [236.05,272.85,309.65,346.45])
    for (let x=-35.1;x< -32;x+=.1) expect(blocked(x,z)).toBe(false)
  for (let x=-40.37;x< -34.65;x+=.1)
    expect(blocked(x,275.77+(-34.65-x)*2.55/5.72)).toBe(false)
  expect(b.count/3).toBeLessThan(4200)
})

test('the surveyed row leaves the spectator pads and through paths clear',()=>{
  const trees=[], shade=vi.fn()
  plantCourtVerge(trees,shade)
  expect(trees.length).toBeGreaterThanOrEqual(10)
  expect(shade).toHaveBeenCalledTimes(trees.length)
  for (const [x,z,,h,lean,,forked,spread] of trees) {
    expect(x).toBeGreaterThan(-39.3)
    expect(x).toBeLessThan(-37.1)
    expect(h).toBeGreaterThan(7)
    expect(h).toBeLessThan(16)
    const stem = new Object3D()
    stem.scale.set(h*spread,h,h*spread)
    stem.rotation.z=lean
    stem.updateMatrix()
    const slices = []
    leaningTrunk({circle(x,z,r,lo,hi){
      if (lo<1.37 && hi>1.37) slices.push(r)
    }},stem,forked==='olive' ? oliveStems : undefined)
    expect(Math.max(...slices)).toBeLessThan(.36)
    expect(Math.max(...slices)).toBeGreaterThan(.13)
    expect(Math.min(Math.abs(z-260),Math.abs(z-333))).toBeGreaterThan(6.6)
    expect(Math.abs(z-277.25)).toBeGreaterThan(2.2)
  }
})

test('the shared chain link leaves a clear view from the front row',()=>{
  const context = {beginPath(){},moveTo(){},lineTo(){},stroke(){}}
  vi.stubGlobal('document',{createElement:()=>({ getContext:()=>context })})
  const meshes=[]
  try {
    tennis({add:m=>meshes.push(m)},new Batch({contacts:createContacts(),bench(){}},[]),ground)
    expect(meshes).toHaveLength(1)
    const image=meshes[0].material.map.image
    // Twelve diamonds per metre. 7.1 pixels per 64 gave 9.24 mm wires
    // and over a quarter of the view from the near seats was opaque.
    const wire = context.lineWidth / image.width / 12
    expect(wire).toBeGreaterThan(.002)
    expect(wire).toBeLessThan(.005)
    // The top is the same net as both sides. Each corner must meet
    // its own post even when the field slopes.
    const { position:p, uv } = meshes[0].geometry.attributes
    // Behind home plate the frame is level even though the terrain
    // slopes. Use emitted geometry so end offsets cannot get lost.
    let screen=0
    for(let j=0;j<p.count;j+=6) {
      if(p.getX(j)> -204.54 || p.getX(j)< -208.74 ||
        p.getZ(j)<371.6 || p.getZ(j)>379.47) continue
      expect(p.getY(j)).toBeCloseTo(p.getY(j+1),5)
      expect(p.getY(j+5)).toBeCloseTo(p.getY(j+2),5)
      for(const [l,r] of [[j,j+3],[j+2,j+4]]) {
        expect(uv.getX(l)).toBe(uv.getX(r))
        expect(uv.getY(l)).toBe(uv.getY(r))
        expect(p.getY(l)).toBe(p.getY(r))
      }
      for(const [lo,hi] of [[j,j+5],[j+1,j+2]]) {
        const length=p.getY(hi)-p.getY(lo)
        expect((uv.getY(hi)-uv.getY(lo))/length).toBeCloseTo(12,4)
      }
      screen++
    }
    expect(screen).toBe(5)
    for (const {a,b,c,d} of goals) {
      const top = [a,b,c,d]
      const roof = [], cornersUV = [new Set(),new Set(),new Set(),new Set()]
      for (let j=0;j<p.count;j+=3) {
        const corners = [j,j+1,j+2].map(k=>top.findIndex(([x,z])=>
          Math.abs(p.getX(k)-x)<.001 && Math.abs(p.getZ(k)-z)<.001 &&
          Math.abs(p.getY(k)-ground(x,z)-2.44)<.001))
        for (const [i,k] of corners.entries())
          if (k!==-1) cornersUV[k].add([uv.getX(j+i),uv.getY(j+i)].join(','))
        if (corners.includes(-1)) continue
        roof.push(...corners)
        for (const k of [j,j+1]) {
          const distance = Math.hypot(p.getX(k+1)-p.getX(k), p.getZ(k+1)-p.getZ(k))
          const tiles = Math.hypot(uv.getX(k+1)-uv.getX(k), uv.getY(k+1)-uv.getY(k))
          expect(tiles/distance).toBeCloseTo(6,3)
        }
      }
      expect(roof).toHaveLength(6)
      expect(new Set(roof).size).toBe(4)
      // The back panel shares its top UVs with the roof. Only the
      // two side panels may start over behind the posts.
      for (const k of [2,3]) {
        expect(cornersUV[k].size).toBe(2)
        expect(cornersUV[k].has([k===2?Math.fround(7.32*6):0,Math.fround(2.44*6)].join(','))).toBe(true)
      }
    }
  } finally {
    for (const m of meshes) {
      m.geometry.dispose()
      m.material.map.dispose()
      m.material.dispose()
    }
    vi.unstubAllGlobals()
  }
})

test('north-facing sign and banners use the existing Braun sheet without enlarging it',()=>{
  const text=[]
  const ctx = new Proxy({ fillText(s){text.push(s)} },{get:(o,k)=>o[k] || (()=>({addColorStop(){}}))})
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  const labels = []
  try {
    gymPlaza({ add:m=>labels.push(m) },new Batch({},[]),ground,ground(-185,407)-.057)
    expect(labels).toHaveLength(1)
    const mesh=labels[0]
    expect(mesh.material.map.image).toMatchObject({width:1536,height:256})
    expect(text).toContain('WELCOME')
    expect(text).toContain('CALTECH ATHLETICS')
    expect(text.filter(s=>s==='CALTECH')).toHaveLength(5)
    expect(text.filter(s=>s==='BEAVERS')).toHaveLength(5)
    const { position:p, normal:n, uv } = mesh.geometry.attributes
    let entrance=0
    for (let i=0;i<p.count;i++) if (p.getZ(i)<365) {
      if (Math.abs(p.getZ(i)-216.18)<.21) entrance++
      expect(n.getZ(i)).toBeLessThan(-.99)
      expect(uv.getX(i)*1536).toBeGreaterThan(407)
      expect(uv.getX(i)).toBeLessThan(1)
      expect(uv.getY(i)).toBeGreaterThan(0)
      expect(uv.getY(i)*256).toBeLessThan(121)
    }
    expect(entrance).toBe(4)
  } finally {
    for (const m of labels) {
      m.geometry.dispose()
      m.material.map.dispose()
      m.material.dispose()
    }
    vi.unstubAllGlobals()
  }
})
