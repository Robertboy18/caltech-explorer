import { test, expect } from 'vitest'
import { approach } from '../src/world/holliston/holliston'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

test.each([
  ['Braun',268,-32.84,false,3.55,4],
  ['Human Resources',208.73,-117.75,true,5.7,6],
])('%s steps connect the sidewalk to the door between the rails',(_,x,z,east,width,count)=>{
  const steps=stepIndex(), g=grid.elevation
  const top=approach({steps,tread:steps.add,box(){}},g,x,z,east,width,count)
  for(const u of east?[-width/3,0,width/3]:[0]){
    let previous
    for(let d=2.15+count*.38;d>0;d-=.05){
      const X=x+(east?d:u), Z=z+(east?u:d)
      expect(steps.blocked(X,Z,.25)).toBe(false)
      const y=steps.height(X,Z,g(X,Z))
      if(previous!==undefined)expect(Math.abs(y-previous)).toBeLessThan(.23)
      previous=y
    }
    expect(previous).toBeCloseTo(top)
  }
})
