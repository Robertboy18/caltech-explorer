import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach, benchSide } from '../src/gameplay/benchReach'
import { grid } from './terrainFixture'
import { karmanWalk } from '../src/world/galcit/karman'
import { labProjections } from '../src/world/galcit/flightLabPlan'

test('the upper return stops low flight without obstructing the recessed door',()=>{
  const contacts=createContacts()
  labProjections(contacts,grid.elevation)
  const x=37.77,z=141.27,y=grid.elevation(x,z)
  expect(contacts.hits(x,z,.25,y,y+1.92)).toBe(false)
  expect(contacts.hits(x,z,.05,2,3)).toBe(true)
  expect(contacts.hits(x,z,.05,11.64,12.2)).toBe(false)
})

test('the two pale benches face an open approach, with solid ends and grounded supports',()=>{
  const seats=[], contacts=createContacts(), boxes=[]
  const shrubs=[]
  const b=new Batch({...stepIndex(),contacts,shrubs,bench(x,z,y,w,d,yaw){
    const seat={x,z,y,w,d,yaw}
    seats.push(seat)
    contacts.box(x,z,w,d,yaw,y-.65,y+.05,seat)
  }},[])
  const emit=b.box.bind(b)
  b.box=(...args)=>{boxes.push(args);emit(...args)}
  karmanWalk(b,grid.elevation)
  expect(seats).toHaveLength(2)
  // The same key opens the lab and seats nearby visitors. Keep the
  // production reach clear across the outdoor map landing.
  for(const z of [141,141.25,141.5])
    expect(benchInReach(seats,{x:36.25,z},grid.elevation(36.25,z),1.65,()=>false)).toBeUndefined()
  for(const seat of seats) {
    const {x,y,z,w,d,yaw}=seat
    expect(w).toBeGreaterThan(1.7)
    expect(w).toBeLessThan(2.6)
    expect(d).toBeGreaterThan(.4)
    expect(benchSide(seat,x,141.265)).toBeGreaterThan(1.26)
    // The walking cylinder stops on the near side of each slab. Reserve a
    // clear foreground just behind the sitter for the portrait camera.
    expect(Math.abs(z-141.265)-d/2-.22).toBeLessThan(1.52)
    for (const [u,,v,height] of shrubs) if (Math.abs(v-z)<3 && height>.92)
      expect(Math.abs(u-x)).toBeGreaterThan(.85)
    const from={x,z:z+.84*Math.cos(yaw)}
    expect(benchInReach(seats,from,grid.elevation(x,from.z),1.39,()=>false)).toBe(seat)
    const feet=boxes.filter(([u,,v,width])=>v===z && width<.4 && Math.abs(u-x)<w/2)
    expect(feet).toHaveLength(2)
    for (const [u,v,,width,h] of feet) {
      expect(v-h/2).toBeLessThanOrEqual(grid.elevation(u,z))
      expect(v+h/2).toBeGreaterThan(y-.16)
      expect(contacts.hits(u,z,.21,y-.32,y+.19)).toBe(true)
    }
  }
  for(let x=33;x<37.65;x+=.125)for(let z=140.9;z<=141.61;z+=.1){
    const y=grid.elevation(x,z)
    expect(contacts.hits(x,z,.5,y,y+1.92),[x,z].join(',')).toBe(false)
  }
  expect(b.count/3).toBeLessThan(1750)
})
