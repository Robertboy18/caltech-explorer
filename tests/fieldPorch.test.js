import { expect, test } from 'vitest'
import { grid } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { fieldBarrier } from '../src/world/athletics/fields'
import { benchInReach } from '../src/gameplay/benchReach'
import { gymPoint, gymBarrier } from '../src/world/braun/braunPlan'
import { fieldSprig } from '../src/world/athletics/fieldGarden'
import { fieldPorch } from '../src/world/athletics/fieldPorch'

const ground=grid.elevation
function make(){
  const seats=[], contacts=createContacts()
  const b=new Batch({contacts,bench(x,z,y,w,d,yaw){
    const seat={x,z,y,w,d,yaw}
    seats.push(seat)
    contacts.box(x,z,w,d,yaw,y-.65,y+.05,seat)
  }})
  fieldPorch(b,ground)
  const blocked=(x,z,r=.22)=>contacts.hits(x,z,r,ground(x,z),ground(x,z)+1.7)
    ||fieldBarrier(x,z,0,r)||gymBarrier(x,z,0,r,1.7)
  return {seats,contacts,b,blocked}
}

test('the short bank at North Field faces the diamond with space to stand and room for the through path',()=>{
  const {seats,contacts,blocked}=make()
  expect(seats.length).toBe(2)
  for(const s of seats){
    const {x,z,y}=s
    expect(z).toBeCloseTo(387.36,1)
    expect(Math.cos(s.yaw)).toBeCloseTo(-1,6)
    expect(y-ground(x,z)).toBeCloseTo(.42,1)
    expect(contacts.hits(x,z,.22,y,y+1.23,s)).toBe(false)
    expect(blocked(x,386.92,.245)).toBe(false)
    expect(benchInReach(seats,{x,z:386.92},ground(x,386.92),1.36,
      (u,v,h)=>contacts.hits(u,v,.03,h,h+.11))).toBe(s)
    for(let j=0;j<3;j++)expect(blocked(x,z+.45*j)).toBe(true)
  }
  for(let x=-193.8;x< -180;x+=.06)expect(blocked(x,390.19,.53)).toBe(false)
  expect(blocked(-184.69,388.45,.01)).toBe(false)
  expect(blocked(-184.69,387.56,.01)).toBe(true)
})

test('four rack hoops and the white planter stop a rider outside the portal and turning lane',()=>{
  const {blocked,b}=make()
  for(let j=0;j<4;j++){
    const [x,z]=gymPoint(9.55,4.12+j*.932)
    expect(blocked(x,z,.1)).toBe(true)
    expect(fieldSprig(x,z,.71)).toBe(0)
  }
  expect(blocked(-188.98,396.91)).toBe(true)
  for(let u=0;u<=17;u+=.1)expect(blocked(...gymPoint(u,8.28),.375),String(u)).toBe(u<1.94)
  for(const t of [389.25,391.16]){
    expect(blocked(-191.57,t,.08)).toBe(true)
  }
  const trim=b.trim.reduce((sum,n,i)=>sum+(i%2?n:-n),0)
  const keep=new Uint8Array(b.count).fill(1)
  for(let i=0;i<b.trim.length;i+=2)keep.fill(0,b.trim[i],b.trim[i+1])
  // Retain the bracket, including the lower corners beneath each
  // footboard, when the small braces and wire tubes drop out.
  const base=ground(-184.69,387.36)
  for(const dx of [-1.891,0,1.891])for(const j of [1,2]){
    const z=387.36+j*.452-.2835
    const y=base+.42+.186*j-.301
    let support=false
    for(let i=0;i<b.count;i++) if(keep[i]&&Math.abs(b.p[i*3]+184.69-dx)<.04 &&
      Math.abs(b.p[i*3+1]-y)<.005&&Math.abs(b.p[i*3+2]-z)<.005) support=true
    expect(support).toBe(true)
  }
  expect(b.count/3).toBeLessThan(2250)
  expect((b.count-trim)/3).toBeLessThan(610)
})
