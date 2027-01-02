import { expect, test } from 'vitest'
import * as T from 'three'
import data from '../public/data/campus.json'
import { flightElevation } from '../src/gameplay/motion'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { buildingIndex, move, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { Batch, structure } from '../src/engine/build'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'

const ground = grid.elevation
const blocks = data.buildings.filter(o => ['066B', '010', '015', '143'].includes(o.code)).map(item => {
  const o = structuredClone(item)
  placeBuilding(o, ground)
  return o
})
const at = buildingIndex(blocks)

function expectRoof(code, x, z, target) {
  const block = at(x, z)
  expect(block?.code).toBe(code)
  const height = roofAt(block,x,z)
  expect(Math.abs(height-target)).toBeLessThan(.09)
  expect(at(x,z,height-.04)).toBe(block)
  expect(at(x,z,height+.5)).toBeUndefined()
  const alt = settledAltitude(at,ground,{ x, z, alt:height-ground(x,z)-.1 })
  expect(ground(x,z)+alt).toBeCloseTo(height+2)
  return block
}

test('five wells rise above three decks without changing the western dome', () => {
  for(const [x,z,top] of [
    [272.14,-273.13,11.13], [279.44,-273.13,11.11], [278.8,-263.17,9.96],
    [278.8,-255.89,9.96], [268.78,-258.15,11.15],
  ]) {
    const block=expectRoof('066B',x,z,top)
    const b=new Batch()
    structure(b,block,ground,new Batch(),new T.Scene())
    let rim=0
    for(let i=0;i<b.count;i++) {
      const [X,Y,Z]=b.p.subarray(3*i,3*i+3)
      if (Math.abs(Y-top)<.003 && Math.hypot(X-x,Z-z)<3) rim++
    }
    expect(rim).toBeGreaterThan(60)
    expect(block.top).toBeGreaterThanOrEqual(top)
  }
  expectRoof('066B',275.82,-273.13,8.09)
  expectRoof('066B',278.8,-259.45,7.88)
  expectRoof('066B',265.78,-261.03,8.17)
  expect(at(257.45,-260.55)?.shop?.cap?.r).toBeCloseTo(3.09)
})

test('low airspace over the center stays open up to the tiled ridge', () => {
  expectRoof('010',40,-421.12,12.25)
  expectRoof('010',40,-433.98,13.14)
  expectRoof('010',53,-421.12,13.3)
  expectRoof('015',23,-384.15,13.64)
  expectRoof('015',37,-379.75,14.6)
  expect(at(10,-443)?.top).toBeCloseTo(13.96)
})

test('the tile edge shades the pavement without blocking the walker', () => {
  expect(at(57.13,-423.64)).toBeUndefined()
  expect(at(57.13,-423.64,ground(57.13,-423.64)+1.6)).toBeUndefined()
  expect(at(57.13,-423.64,11.23)?.code).toBe('010')
  expect(at(57.13,-423.64,12.36)).toBeUndefined()
})

test('the AWS screen allows access from the east', () => {
  expectRoof('143',286,-348,13.5)
  expectRoof('143',263.4,-348,16.76)
  expectRoof('143',277,-356.86,16.79)
  expectRoof('143',278,-339.66,16.76)
  expectRoof('143',279,-348,16.37)
  expectRoof('143',275,-354,15.39)
  expectRoof('143',272,-344,14.66)
  expectRoof('143',255,-358.67,14.75)
  expect(at(286,-348,15.7)).toBeUndefined()
  expect(at(263.4,-348,15.7)?.code).toBe('143')
})

test('a narrow screen or well hides a distant label only below the rim', () => {
  const sight=(x,X,z,y)=>obscured(at, {x,y,z}, {x:X,y,z})
  expect(sight(257,294,-351,15.9)).toBe(true)
  expect(sight(257,294,-351,17.5)).toBe(false)
  expect(sight(271,293,-263.17,9.9)).toBe(true)
  expect(sight(271,293,-263.17,10.8)).toBe(false)
})

const clear = (x,z,y) => !flightBlocked(at,()=>false,ground,x,z,y)
const settle = (x,z,y) => settledAltitude(at,ground,{x,z,alt:y-ground(x,z)})+ground(x,z)
test('a 60Hz or delayed frame cannot jump through an 18cm screen',()=>{
  for (const dt of [1/60,1/30,.09]) for (const sign of [1,-1]) {
    for (const [x,z,a,b] of [[263.4,-351,1,0],[281,-356.9,0,1],[281,-339.7,0,1]]) {
      const p={x:x-sign*.24*a,z:z-sign*.24*b}
      expect(clear(p.x,p.z,16)).toBe(true)
      move(p,22*dt*sign*a,22*dt*sign*b,(X,Z)=>!clear(X,Z,16))
      expect(((p.x-x)*a+(p.z-z)*b)*sign).toBeLessThan(-.089)
      expect(clear(x,z,18.4)).toBe(true)
    }
  }
})

test('the gaps between the flight probes catch either projecting cornice',()=>{
  for(const [x,z,y] of [[57.34,-421,11.8],[57.8,-385.47,14.2]]) {
    expect(clear(x,z,y)).toBe(false)
    expect(settle(x,z,y)).toBeGreaterThan(y+1)
    expect(settle(x,z,y-2)).toBeCloseTo(y-2)
    expect(clear(x,z,y+2)).toBe(true)
  }
})

test('uncovered footprint slivers do not inherit the tallest local stack',()=>{
  expect(settle(249,-337.8,15.8)).toBeCloseTo(15.8)
  expect(settle(24,-428,13.5)).toBeCloseTo(13.5)
  expect(at(249,-337.8)?.code).toBe('143')
  expect(at(24,-428)?.code).toBe('010')
})

test('the Chester cabinets stand above their own decks without lifting the tile slopes', () => {
  for(const [x,z,top] of [[38.7,-419.295,14.42],[21.062,-384.468,15.98],
      [44.944,-385.4,15.94],[33.3,-423.6,13.94],[48.5,-415.56,14]])
    expectRoof(x<24||z> -400?'015':'010',x,z,top)
  expectRoof('010',40,-421.12,12.25)
  expectRoof('015',33,-384,13.64)
  expect(!!obscured(at,{x:7,z:-384.45,y:15.2},{x:64,z:-384.45,y:15.2})).toBe(true)
  expect(at(35,-421).top).toBeGreaterThanOrEqual(14.42)
  expect(at(23,-384).top).toBeGreaterThanOrEqual(15.94)
})

test('the southeast terrace has a one-storey parapet, shade, tables and open space', () => {
  for (const [x,z,h] of [[276.1,-332.13,8.67],[280,-331,9.78],[290.12,-334,9.78],
    [275.46,-334,9.78],[276,-336.72,12.06],[284.4,-332.5,10.9]])
    expectRoof('143',x,z,h)
  expect(settle(276.1,-332.13,11)).toBeCloseTo(11)
  expect(clear(283.5,-334.16,12.6)).toBe(true)
  expect(obscured(at, {x:265,z:-332.5,y:10.8}, {x:294,z:-332.5,y:10.8})).toBe(true)
  expect(obscured(at, {x:265,z:-332.5,y:11.6}, {x:294,z:-332.5,y:11.6})).toBe(false)
})

test('descending beside each thin screen preserves the horizontal margin', () => {
  for (const [x,z,dx,dz] of [[263.25,-351,1,0],[281,-357.05,0,1],[281,-339.55,0,-1]]) {
    let y=19
    for(let i=0;i<18;i++) y=settle(x,z,y-17/60)
    expect(y).toBeGreaterThan(18.7)
    expect(clear(x,z,y)).toBe(true)
    const p={x,z}
    move(p,dx*22/60,dz*22/60,(X,Z)=>!clear(X,Z,y))
    expect(clear(p.x,p.z,y)).toBe(true)
  }
})

test('sunshades stop the camera at blade height but leave the air beneath them open',()=>{
  const x=270.46,z=-336.8
  expect(clear(x,z,8.2)).toBe(true)
  expect(settle(x,z,8.2)).toBeCloseTo(8.2)
  expect(clear(x,z,10.31)).toBe(false)
  expect(clear(x,z,12.55)).toBe(false)
  expect(clear(x,z,14.5)).toBe(true)
})

test.each([[274,-336.95,7.7],[270.46,-336.99,8],[57.34,-421,9.8],[57.8,-385.47,12.2]])(
  'rising beneath an overhang at %f never wedges or lifts the eye through the soffit', (x,z,start) => {
    let y=start
    for (let frame=0;frame<18;frame++) {
      const delta = frame%5 ? 17/60 : .82
      const next = flightElevation(y,delta,atY=>obstruction(at,()=>false,ground,x,z,atY,false))
      const after=settle(x,z,next)
      expect(after).toBeCloseTo(next,5)
      expect(clear(x,z,after)).toBe(true)
      y=after
    }
    expect(y).toBeGreaterThan(start+.2)
    expect(y).toBeLessThan(start+2.6)
  },
)
test.each([[263.25,-351],[281,-357.05],[281,-339.55]])(
  'a low restored pose by the screen at %f settles fully on the first frame', (x,z)=>{
    const y=settle(x,z,ground(x,z)+3)
    expect(clear(x,z,y)).toBe(true)
    expect(settle(x,z,y)).toBeCloseTo(y,5)
    expect(y).toBeGreaterThan(18.7)
  },
)
