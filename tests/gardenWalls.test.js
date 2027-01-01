import { expect,test } from 'vitest'
import { gardenBarrier, gardenScreen } from '../src/world/grounds/gardenWalls'
import { stepIndex } from '../src/gameplay/stairs'
import { courtSteps } from '../src/world/beckman/beckmanCourt'

test('the hedge above the wall shades the lens but leaves flight and both gateways open',()=>{
  const g=(x,z)=>.02*z-1
  for(const z of [6,18,30,36]){
    const y=g(25.3,z)
    expect(gardenScreen(24.69,z,y+2.35,g)).toBe(true)
    expect(gardenScreen(25.3,z,y+2.69,g)).toBe(false)
    expect(gardenScreen(23,z,y+2.31,g)).toBe(false)
    expect(gardenBarrier(25.3,z,2.35,.22)).toBe(false)
  }
  for(const z of [3.475,38.45]) expect(gardenScreen(25.3,z,g(25.3,z)+2.3,g)).toBe(false)
})

test('Alumni Garden gates leave both approaches clear for bikes',()=>{
  for(const z of [3.475,38.45]){
    for(let x=22;x<29;x+=.1)expect(gardenBarrier(x,z,0,.55)).toBe(false)
    expect(gardenBarrier(25.3,z+2,0,.22)).toBe(true)
  }
  expect(gardenBarrier(12,.3,0,.22)).toBe(true)
  expect(gardenBarrier(-93,-2.7,0,.22)).toBe(true)
})

test('both ends of both Beckman stairs have capped concrete returns',()=>{
  for(const dir of [-1,1]){
    const boxes=[]
    const steps = stepIndex()
    courtSteps({steps,tread:steps.add,box(...args){boxes.push(args)}},0,()=>0,0,0,dir)
    for(const s of [-1,1]){
      const ends=boxes.filter(([x])=>x===s*7.87)
      expect(ends.map(a=>a.slice(3,7))).toEqual([[.16,.92,2.32,'#eee8db'],[.23,.1,2.32,'#d6cbbb']])
    }
  }
})

test('Dabney north screens frame an unobstructed stair and landing',()=>{
  for(const x of [-16,-6])expect(gardenBarrier(x,9.07,0,.22)).toBe(true)
  for(const x of [-18.22,-3.48])expect(gardenBarrier(x,13,0,.22)).toBe(true)
  for(let z=7;z<17;z+=.2)expect(gardenBarrier(-10.125,z,0,.55)).toBe(false)
})
