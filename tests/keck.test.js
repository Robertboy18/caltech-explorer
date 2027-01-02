import { expect, test } from 'vitest'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'
import { keckCourt } from '../src/world/keck/keck'

const steps=stepIndex(),g=grid.elevation
keckCourt({steps,tread:steps.add,box(){},cyl(){},shape(){}},g)
const floor=(x,z)=>steps.height(x,z,g(x,z))
const porch=g(-84,-247)+.62

test('both Tolman-Bacher paths climb to porch grade between the handrails',()=>{
  for(const [x,start,s,count] of [[-78.05,-249.4,1,3],[-78.05,-246.4,1,2],[-83.72,-203.64,-1,6]]){
    let y=floor(x,start-s*.1)
    for(let i=0;i<=count;i++){
      const z=start+s*(i+.5)*.38
      expect(steps.blocked(x,z,.24)).toBe(false)
      const next=floor(x,z)
      expect(Math.abs(next-y)).toBeLessThan(.22)
      y=next
    }
    expect(y).toBeCloseTo(count===3?floor(-78.05,-247.33):porch)
  }
})

test('east ramp rises continuously to the intermediate landing behind the sign',()=>{
  const z=-247.33,top=floor(-78.05,z),low=floor(-62.41,z)
  expect(top-low).toBeGreaterThan(.7)
  for(let i=0;i<=100;i++){
    const x=-62.41-14.58*i/100
    expect(steps.blocked(x,z,.24)).toBe(false)
    expect(floor(x,z)).toBeCloseTo(low+(top-low)*i/100)
  }
})
