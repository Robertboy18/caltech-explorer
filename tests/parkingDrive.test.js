import { expect, test } from 'vitest'
import { grid, walk } from './terrainFixture'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import campus from '../public/data/campus.json'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { driveSolids } from '../src/world/athletics/parkingDrive'

const dry = () => false
const blocked = (x,z,bike) => !!obstruction(dry,dry,walk,x,z,undefined,bike)

test('both P3 lanes meet the USGS ground profile, from the approach to the west portal', () => {
  // Heights relative to 231.98 m. B23 lane medians, around each station.
  const samples = [
    [-98,-8.37],[-95,-8.16],[-92,-7.91],[-90,-7.74],[-83,-6.99],
    [-77,-6.35],[-70,-5.7],[-65,-5.17],[-60,-4.69],[-57,-4.46],
    [-54,-4.24],[-51,-4.05],
  ]
  for (const [x,h] of samples) for (const z of [399.75,401.2,403.5,405.32,406.6])
    expect(Math.abs(walk(x,z)-h),x+','+z).toBeLessThan(.12)
})

test('the mapped driveway is continuous across both lanes on foot and by bike', () => {
  const lines = [400.12,401.2,403,403.5,405.22,406.67]
  // Both slabs follow one grade. Only the small, red-edged concrete
  // refuge stands above that pavement at the mouth of the drive.
  function pavement(x,z) {
    const h=grid.elevation(x,z)
    const u=x-Math.max(-53,Math.min(-51.47,x))
    const raised=u*u+(z-403.37)**2 <= 1.02**2
    expect(walk(x,z)).toBeCloseTo(raised ? -4.16+.029*(x+54) : h,5)
    return h
  }
  for (const z of lines) {
    let last = pavement(-98,z)
    for (let x=-97.875;x<=-51;x+=.125) {
      const y=pavement(x,z)
      expect(y).toBeCloseTo(pavement(x,403.09),4)
      expect(y-last).toBeGreaterThan(-.001)
      expect(y-last).toBeLessThan(.014)
      if (x>=-94 && x<=-61) expect((y-last)*8).toBeCloseTo(.101,3)
      for (const ride of [false,true])
        expect(blocked(x,z,ride),[x,z,ride].join()).toBe(false)
      last=y
    }
  }
  const paths=alignPaths(campus.paths)
  const end=paths[23][0].at(-1)
  expect(end[0]).toBeGreaterThan(-98.25)
  expect(end[0]).toBeLessThan(-96)
  expect(end[1]).toBeGreaterThan(400)
  expect(end[1]).toBeLessThan(406)
})

test('the stop, parapets and hanging clearance bar keep the underpass open', () => {
  for(const ride of [false,true]){
    for(const z of [400,401.15,403.55,406.5]) expect(blocked(-98.92,z,ride)).toBe(true)
    for(let x=-98;x<=-56;x+=.25) {
      for (const z of [399.19,407.68])
        expect(blocked(x,z,ride),[x,z,ride].join()).toBe(true)
    }
  }
  const hit = (x,z,y)=>!!flightBlocked(dry,dry,walk,x,z,y)
  for(const z of [400,401.7,403.5,405.1,406.91]){
    expect(hit(-59.6,z,-1.53)).toBe(true)
    expect(hit(-59.8,z,-2.22)).toBe(true)
    expect(hit(-59.6,z,-2.97)).toBe(false)
    expect(hit(-59.6,z,.2)).toBe(false)
    expect(hit(-77,z,-3.1)).toBe(false)
  }
  expect(hit(-98.92,404,-5.88)).toBe(true)
  expect(hit(-98.92,404,-1.24)).toBe(false)
})

test('the parking marker and rail protect the verge without closing the sidewalk',()=>{
  const parts=[]
  driveSolids((x,z,w,d,a,lo,hi)=>parts.push({x,z,w,d,a,lo,hi}))
  const hit=(x,z,y)=>parts.some(p=>Math.abs(x-p.x)<=p.w/2 && Math.abs(z-p.z)<=p.d/2 && p.lo<=y && y<=p.hi)
  for(const z of [400.28,406.59]) for(let i=0;i<40;i++)
    expect(hit(-59.8,z,-2.08+i*.014),'hanger '+z).toBe(true)
  for(const x of [-96,-90,-82,-67,-60,-57.2]) {
    expect(hit(x,407.68,-2.91),'guard '+x).toBe(true)
    expect(hit(x,407.68,-2.15)).toBe(false)
  }
  expect(blocked(-51.85,393.55,false)).toBe(true)
  for(let z=389;z<414;z+=.06) expect(blocked(-50.25,z,true),String(z)).toBe(false)
})
