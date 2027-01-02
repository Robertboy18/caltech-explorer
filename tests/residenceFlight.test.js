import { expect, test } from 'vitest'
import { occupied, roofAt, settledAltitude } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { solarBanks } from '../src/world/bechtel/bechtelRoofPlan'
import { bechtelRoof } from '../src/world/bechtel/bechtelRoof'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const home=structuredClone(campus.buildings.find(b=>b.code==='014'))
placeBuilding(home,grid.elevation)
const at=(x,z,y)=>occupied([home],x,z,y)
const boxes=[]
bechtelRoof({box(...p){boxes.push(p)},fine:f=>f()},home.base)

// Center heights from B23 lines fitted along north–south strips after
// registering the three wing groups and the dining pavilion separately.
const centers=[
  16.10,16.15,16.15,16.05,16.04,16.08,16.01,12.60,12.60,12.62,12.61,
  16.11,16.16,16.13,9.79,9.67,9.76,9.65,
]
function clearAbove(x,z,h) {
  expect(roofAt(home,x,z)).toBeCloseTo(h,3)
  expect(at(x,z,h-.03)).toBe(home)
  expect(at(x,z,h+.53)).toBeUndefined()
  expect(settledAltitude(at,grid.elevation,{x,z,alt:h-.04-grid.elevation(x,z)}))
    .toBeCloseTo(h+2-grid.elevation(x,z),3)
  expect(home.top).toBeGreaterThanOrEqual(h-.01)
}

test('the stepped decks stay low between roof fittings',()=>{
  for(const [x,z,y] of [[41,-332,11.14],[90,-322,11.14],[25,-289,7.47],[75,-279,5.52]])
    expect(roofAt(home,x,z)).toBeCloseTo(home.base+y,4)
})
test('module centers follow the shallow surveyed slopes and meet flight clearance',()=>{
  let modules=0
  for (const [i,{x,z,w,d,cols,rows}] of solarBanks.entries()) {
    const mid=roofAt(home,x,z)
    expect(Math.abs(mid-centers[i])).toBeLessThan(.121)
    const slope=(roofAt(home,x,z-.36)-roofAt(home,x,z+.36))/.72
    expect(slope).toBeGreaterThan(.055)
    expect(slope).toBeLessThan(.11)
    const parts=boxes.filter(([a,,b,W,,D])=>W===.97&&D===1.89&&Math.abs(x-a)<w/2&&Math.abs(z-b)<d/2)
    expect(parts).toHaveLength(cols*rows)
    for(const [a,b,c,,h,,,yaw,roll,pitch] of parts) {
      expect([yaw,roll]).toEqual([0,0])
      expect(Math.tan(pitch)).toBeCloseTo(slope,5)
      clearAbove(a,c,b+h/2/Math.cos(pitch))
      modules++
    }
  }
  expect(modules).toBe(537)
})
test.each([
  [35.6,-326.10,16.97],[43.35,-325.33,16.85],[31.58,-322.6,16.42],
  [107.18,-336.35,16.86],[111.70,-329.15,16.84],[39,-282.95,13.42],[106.45,-288.4,16.71],
])('flight and the service curb at %s, %s use the same height',(x,z,measured)=>{
  const top=roofAt(home,x,z)
  expect(Math.abs(top-measured)).toBeLessThan(.09)
  const stack=boxes.filter(([u,,v])=>u===x && v===z)
  expect(Math.max(...stack.map(([,y,,,h])=>y+h/2))).toBeCloseTo(top,4)
  clearAbove(x,z,top)
})
test.each([[104,-281.05],[111.7,-281.05],[111.7,-286.6]])(
  'the dark east-wing rack at %s, %s has a sloping face on an open frame',(x,z)=>{
    const top=roofAt(home,x,z-.94)
    expect(top).toBeGreaterThan(17.31)
    expect(top).toBeLessThan(17.78)
    expect(roofAt(home,x,z+.9)).toBeLessThan(16)
    expect(boxes.some(([u,,v,w,h,,,,,pitch])=>u===x&&Math.abs(v-z)<.1&&w>5&&h<.17&&pitch>.6)).toBe(true)
    clearAbove(x,z-.94,top)
  })

test('the collision footprint includes the full thickness of each pitched carrier',()=>{
  const tilted=boxes.filter((p)=>p[9]>0&&p[3]>1.68&&p[4]>.04)
  expect(tilted).toHaveLength(18 + 3 + 2) // Main fields, east frames, west returns.
  for (const [x,y,z,,h,d,,,,a] of tilted) {
    for(const end of [-1,1]) for (const side of [-1,1]) {
      const u=side*h*.49, v=end*(d/2-.0001)
      const level=y+u*Math.cos(a)-v*Math.sin(a)
      const probe=z+u*Math.sin(a)+v*Math.cos(a)
      expect(at(x,probe,level),[x,probe,level].join()).toBe(home)
      expect(roofAt(home,x,probe)).toBeGreaterThanOrEqual(level-.001)
    }
  }
})

test('Float32 vertex upload cannot open a seam along a roof edge',()=>{
  const tilted=boxes.filter(p=>p[9]>0&&p[3]>1.68&&p[4]>.04)
  for (const [x,y,z,w,h,d,,,,a] of tilted) {
    for(const dx of [-w/2,w/2]) for (const dy of [-h/2,h/2]) for(const dz of [-d/2,d/2]) {
      const u=Math.fround(x+dx)
      const top=Math.fround(y+dy*Math.cos(a)-dz*Math.sin(a))
      const v=Math.fround(z+dy*Math.sin(a)+dz*Math.cos(a))
      expect(at(u,v,top-.00001),[u,v,top].join()).toBe(home)
      expect(roofAt(home,u,v)).toBeGreaterThanOrEqual(top-.000025)
    }
  }
})

test('the survey outline and the installed east-wing racks have distinct clearances',()=>{
  const raw=campus.buildings.find(b=>b.code==='014')
  const outline={...raw,base:home.base,bounds:home.bounds,top:home.base+raw.h}
  for(const z of [-313,-320]){
    expect(occupied([outline],110,z,home.base+11.5)).toBeUndefined()
    expect(at(110,z,home.base+11.5)).toBe(home)
    const installed=roofAt(home,110,z)
    expect(installed).toBeGreaterThan(home.base+12)
    clearAbove(110,z,installed)
  }
})

test('a short strip joins the south ends of the paired west banks, leaving a U-shaped opening',()=>{
  const visible=boxes.filter(([x,,z,w,h,d])=> x>26.165 && x<29.305 &&
    z > -309.4 && z < -307 && w>.9 && d>1.4 && h<.045)
  expect(visible).toHaveLength(3)
  for (const [x,y,z,,,,,,,tilt] of visible) {
    const top=y+.0175/Math.cos(tilt)
    expect(Math.abs(top-12.43)).toBeLessThan(.08)
    clearAbove(x,z,top)
  }
  for(const x of [26.24,27.74,29.2]) {
    expect(roofAt(home,x,-310.3)).toBeCloseTo(home.base+7.47,3)
    expect(roofAt(home,x,-306)).toBeCloseTo(home.base+7.47,3)
    expect(roofAt(home,x,-307.4)).toBeGreaterThan(12.28)
  }
})
