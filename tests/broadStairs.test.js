import {expect,test} from 'vitest'
import {broadWalk} from '../src/world/broad/broadStairs'

test('walk both switchbacks and bridges in both directions without jumping floors',()=>{
  const base=5.08,rise=15.4/3
  let y, x=-157, z=-221
  function walk(X,Z){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.32)
    const dx=(X-x)/n,dz=(Z-z)/n
    for(let i=0;i<n;i++){
      x+=dx
      z+=dz
      const next=broadWalk(x,z,y,base,rise)
      expect(next).not.toBeNull()
      expect(Math.abs((next??base)-(y??base))).toBeLessThan(.45)
      y=next
    }
  }
  for(let level=1;level<=2;level++){
    walk(-155.5,-221)
    walk(-155.5,-212.9)
    walk(-153.9,-212.9)
    walk(-153.9,-221)
    walk(-166.3,-221)
    expect(y).toBeCloseTo(base+rise*level)
    expect(broadWalk(x,-223.1,y,base,rise)).toBeNull()
  }
  for(let level=1;level>=0;level--){
    walk(-153.9,-221)
    walk(-153.9,-212.9)
    walk(-155.5,-212.9)
    walk(-155.5,-221)
    expect(y).toBeCloseTo(base+rise*level)
  }
  walk(-162,-221)
  expect(y).toBeUndefined()
})
