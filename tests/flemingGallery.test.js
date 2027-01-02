import { expect, test } from 'vitest'
import { acceptMove } from '../rooms/motion'
import { arrivalBlock, staticBlock } from '../rooms/playfield'
import { createWorld } from '../rooms/world'
import { walk } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { galleryAt } from '../src/world/houses/houseGalleries'
import { southFront, southPassage } from '../src/world/houses/southHouses'

const house = { code: '057', base: -1.5 }
const { l, r, wall } = galleryAt(house.code, 186)
const boxes = []
const batch = {
  box(x, y, z, w, h, d, color) {
    boxes.push({ x, y: y - house.base, z, w, h, d, color })
  },
  cyl() {},
  quad() {},
}
southFront(batch, house, r, 105.6, l, 105.62)
const glass = boxes.filter((b) => b.color === '#374955')
const fromPortal = (a, b) => b.x - a.x
const upper = glass.filter((b) => b.y > 3).sort(fromPortal)
const lower = glass.filter((b) => b.y < 3).sort(fromPortal)
const lamps = boxes.filter((b) => b.color === '#fff3d4')
const bars = boxes.filter((b) => b.x > r - 3 && b.z > wall && b.h > 2 && b.w < 0.05 && b.y < 2)

test('Fleming has six upper openings and three smaller windows under bays 2, 5 and 6', () => {
  expect(upper).toHaveLength(6)
  expect(lower).toHaveLength(3)
  for (const [i, bay] of [1, 4, 5].entries()) expect(lower[i].x).toBeCloseTo(upper[bay].x, 1)
  for (const pane of glass) {
    const front = pane.z - pane.d / 2
    const frame = boxes.filter((b) =>
      Math.abs(b.x - pane.x) < pane.w / 2 && Math.abs(b.y - pane.y) < pane.h / 2 &&
      b.z - b.d / 2 < front && b.z > wall - 0.3)
    expect(frame.filter((b) => b.w < 0.1 && b.h >= pane.h)).toHaveLength(1)
    expect(frame.filter((b) => b.h < 0.1 && b.w >= pane.w)).toHaveLength(pane.y > 3 ? 3 : 2)
    if (pane.y < 3) {
      expect(front).toBeGreaterThan(wall + 0.07)
      expect(frame.every((b) => b.z - b.d / 2 > wall)).toBe(true)
    }
  }
})

test('the grille, wall lights and blank central span follow the westward approach', () => {
  expect(lamps).toHaveLength(3)
  expect(bars.length).toBeGreaterThan(8)
  const gate = { x: (Math.min(...bars.map((b) => b.x)) + Math.max(...bars.map((b) => b.x))) / 2 }
  expect(gate.x).toBeCloseTo(upper[0].x, 1)
  const order = [gate, ...lamps, ...lower].sort(fromPortal)
  expect(order.map((b) => b === gate ? 'grille' : lamps.includes(b) ? 'lamp' : 'window')).toEqual([
    'grille', 'lamp', 'window', 'lamp', 'window', 'lamp', 'window',
  ])
  expect(order[3].x).toBeCloseTo((l + r) / 2, 1)
  expect(boxes.some((b) => Math.abs(b.x - gate.x) < b.w / 2 &&
    b.y < 0.2 && b.z < wall && b.z > wall - 0.1)).toBe(false)
})

test('the stepped plaster at the two grille corners abuts without overlapping faces', () => {
  for (const end of [bars[0].x, bars.at(-1).x]) {
    const corners = boxes.filter((b) => Math.abs(b.x - end) < b.w / 2 + 0.001 &&
      b.w < 0.4 && b.y > 2.5 && b.y < 2.78 && Math.abs(b.z - b.d / 2 - wall) < 0.001)
      .sort((a, b) => a.y - b.y)
    expect(corners).toHaveLength(2)
    const [low, high] = corners
    expect(low.w).toBeLessThan(high.w)
    expect(low.y + low.h / 2).toBeCloseTo(high.y - high.h / 2)
  }
})

test('the west passage stays open to the portal and all window and grille recesses are backed', () => {
  for (let x = l + 0.05; x < r; x += 0.1) {
    expect(southPassage(house, x, 107.19, house.base + 1.8)).toBe(true)
    expect(southPassage(house, x, wall, house.base + 1.8)).toBe(false)
    for (const height of [0.22, 1.8, 2.7]) {
      expect(boxes.some((b) =>
        Math.abs(b.x - x) <= b.w / 2 && Math.abs(b.y - height) <= b.h / 2 &&
        b.z > wall && b.z + b.d / 2 >= wall + 0.25)).toBe(true)
    }
  }
  for (const x of [l + 0.04, r - 0.04, r + 0.35])
    expect(southPassage(house, x, 107.19, house.base + 1.8)).toBe(true)
})

test('Fleming’s north return has two deep bracketed openings and three casements above',()=>{
  const front=[]
  const model={...batch,box(x,y,z,w,h,d,c,a=0){
    if(a===0 && z<105.53)front.push({x,y:y-house.base,z,w,h,d,c})
  }}
  southFront(model,house,178.13,104.91,168.48,104.92)
  const covers=(x,v)=>front.some(p=>Math.abs(x-p.x)<p.w/2 && Math.abs(v-p.y)<p.h/2 &&
    p.z+p.d/2>104.94 && p.z-p.d/2<105.46)
  for(const x of [170.8,175.85]){
    expect(covers(x,.9)).toBe(true)
    for(const h of [1.4,2,2.85]) expect(covers(x,h)).toBe(false)
    expect(covers(x,3.5)).toBe(true)
    const brackets=front.filter(p=>Math.abs(x-p.x)<1 && p.y<1.1 && p.z<104.92 && p.w<.49 && p.w>.18)
    expect(brackets.filter(p=>p.x<x).length).toBeGreaterThanOrEqual(2)
    expect(brackets.filter(p=>p.x>x).length).toBeGreaterThanOrEqual(2)
  }
  for(const h of [.2,1.6,2.7,3.4]) expect(covers(173.3,h)).toBe(true)
  const openings=front.filter(p=>p.c==='#374955' && p.y>4)
  expect(openings.map(p=>p.x).sort((a,b)=>a-b)).toEqual([170.36,173.3,176.24])
  const strip=front.find(p=>p.y>4&&p.w>9.5&&p.h<.16)
  for(const p of openings) expect(strip.y+strip.h/2).toBeLessThan(p.y-p.h/2)
})

test('the shaded back wall reads darker than the sunlit plaster through both openings',()=>{
  const b=new Batch()
  southFront(b,house,178.13,104.91,168.48,104.92)
  southFront(b,house,r,105.6,l,105.62)
  function red(match){
    let high=0
    for(let i=0;i<b.count*3;i+=3)
      if(match(b.p[i],b.p[i+1]-house.base,b.p[i+2])) high=Math.max(high,b.c[i])
    expect(high).toBeGreaterThan(0)
    return high
  }
  const street=red((x,y,z)=>z>104.91 && z<104.93 && y>3.9 && y<4.1)
  const low=red((x,y,z)=>Math.abs(z-108.26)<.001 && x<178.25 && y<-.8)
  const high=red((x,y,z)=>Math.abs(z-108.26)<.001 && x<178.25 && Math.abs(y-4.15)<.001)
  const gallery=red((x,y,z)=>z>108.34 && x>179 && y>2.77 && y<2.79)
  const upper=red((x,y,z)=>z>108.34 && x>179 && Math.abs(y-7.327)<.01)
  expect(street).toBeGreaterThan(.84)
  expect(upper).toBeCloseTo(street,2)
  expect(gallery/street).toBeLessThan(.61)
  expect(low/street).toBeLessThan(.42)
  expect(high/low).toBeLessThan(.7)
})

test.each([0, 2])('room travel and arrival agree on the west passage in mode %i', mode => {
  const bike = mode === 2
  for (const x of [170.8, 173.3, 175.85]) for (const z of [104.25, 105.14]) {
    expect(staticBlock(x,z)).toBe(true)
    expect(arrivalBlock(x,z,bike)).toBe(true)
  }
  const pose = (x,z,yaw) => ({ x, z, y:walk(x,z), yaw, pitch:0, mode, room:'', sitting:false })
  for (const z of [106.95, 107.05, 107.19, 107.25]) {
    const player = { id:1, pose:pose(158,z,Math.PI/2) }
    const room = { players:[player], world:createWorld(Date.UTC(2026,11,20,22)), carts:[] }
    let t = 0
    for (const dir of [1,-1]) for (let i=1; i<=162; i++) {
      const x = (dir === 1 ? 158 : 198.5) + dir*i/4
      expect(arrivalBlock(x,z,bike),[x,z].join()).toBe(false)
      const step = pose(x,z,dir*Math.PI/2)
      const next = acceptMove(room,player,step,t+=100)
      expect(next.pose,[x,z].join()).toEqual(step)
      player.pose = next.pose
    }
  }
})
