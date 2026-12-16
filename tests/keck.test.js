import { expect, test } from 'vitest'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/stairs'
import { keckCourt } from '../src/keck'

test('both Tolman-Bacher paths climb to porch grade between the handrails',()=>{
  const steps=stepIndex(),g=grid.elevation
  keckCourt({steps,tread:steps.add,box(){},cyl(){},shape(){}},g)
  for(const [x,start,s] of [[-82.86,-247.5,1],[-83.72,-203.64,-1]]){
    let y=g(x,start)
    for(let i=0;i<=(s>0?5:7);i++){
      const z=start+s*(i-.5)*.38
      expect(steps.blocked(x,z,.24)).toBe(false)
      const next=steps.height(x,z,g(x,z))
      expect(Math.abs(next-y)).toBeLessThan(.22)
      y=next
    }
    expect(y).toBeCloseTo(g(-84,-247)+.62)
  }
})
