import {expect,test} from 'vitest'
import { inTagView } from '../src/together/peers'
test('teammate labels avoid repeated map arrow swaps at distance and frustum edges',()=>{
  const center = {x:0,y:0,z:.9}
  let on = false
  const run = [34,35.9,36.1,35.9,36.1,35.6,34.8].map(r => on = inTagView(center,r,on))
  expect(run).toEqual([true,true,false,false,false,false,true])
  for (const s of [-1,1]) {
    const rim = {...center,x:.93*s}
    expect(inTagView(rim,10,false)).toBe(false)
    expect(inTagView(rim,10,true)).toBe(true)
    expect(inTagView({...rim,z:1.1*s},10,true)).toBe(false)
  }
})
