// The metre grid takes the lowest of four corners to keep tight lanes
// open. Retain the thin edges it would lose as [west,east,north,south,
// bottom,top] in world metres. The room needs no renderer imports.
import { northLink, upperResidence, westRecess, wings } from '../src/pavilionPlan.js'
import { keckBeds, keckRacks } from '../src/keckBeds.js'
import { returnContacts } from '../src/browneReturn.js'
import { pageUnits, pageWall, lloydShelter } from '../src/northShelters.js'
import { bendSeats } from '../src/bendSeats.js'
import { keckSeats } from '../src/keckSeats.js'
import { labApproaches } from '../src/labStoops.js'
import { crossingRails } from '../src/tennisCrossing.js'
import { brownSolids } from '../src/brownBays.js'
import { stopSolids } from '../src/tennisVerge.js'
import { fieldVerge } from '../src/fieldGarden.js'
import { crossingPosts } from '../src/crossingSignals.js'
import { gateVerge } from '../src/gateVerge.js'
import { athenaeumGate } from '../src/athenaeumGate.js'
import { steeleWalkBoxes } from '../src/steeleWalk.js'
import { beacons } from '../src/fieldBeacons.js'
import { courtLights, pageLights } from '../src/diningStair.js'
import { courtPanels } from '../src/courtGuard.js'
import { eastPanels } from '../src/mooreLinkPlan.js'
import { broadGuards, corner } from '../src/broadLanding.js'
import { broadPanels } from '../src/broadEntrance.js'
import { armsPanels } from '../src/armsRoof.js'
import { flemingPassage } from '../src/southHouses.js'

export function flightPanels(buildings, ground) {
  const home = buildings.find(b => b.code === '014')
  const house = buildings.find(b => b.code === '057')
  const panels = []
  const solid = (l,r,t,b,cap,base = -50) => {
    if (![l,r,t,b,base,cap].every(Number.isFinite) || l>=r || t>=b || base>=cap)
      throw Error('Invalid wall or overhang')
    panels.push([l,r,t,b,base,cap])
  }

  // The crossings use only cardinal orientations. A minimum panel thickness
  // of 6 cm keeps a centimetre-packed centre inside a thin sign, comfortably
  // within local flight clearance (22 cm). Bound circles from the inside.
  const panel=(x,z,w,d,low,high)=>solid(x-w/2,x+w/2,z-d/2,z+d/2,high,low)
  const box=(x,z,w,d,a,lo,hi)=>{
    if (Math.abs(Math.sin(a*2))>1e-6) throw Error('Non-cardinal flight panel')
    if (Math.abs(Math.sin(a))>.5) [w,d]=[d,w]
    panel(x,z,Math.max(.06,w),Math.max(.06,d),lo,hi)
  }
  const circle=(x,z,r,lo,hi)=>panel(x,z,r*Math.SQRT2,r*Math.SQRT2,lo,hi)
  const probe={box(){},cyl(){},quad(){},contacts:{box,circle}}
  if (buildings.some(o=>o.code==='041')) {
    // The landing and rails were built from bare terrain. A second pass
    // using the finished tread tops would add the climb twice.
    labApproaches({box(){},tread(){},steps:{add(){},solids:{box,wall:box}}},ground.terrain)
  }
  if (buildings.some(o=>o.code==='078')) {
    keckBeds(probe,ground.terrain)
    keckRacks(probe,ground.terrain)
    keckSeats({...probe,bench(x,z,y,w,d,a){box(x,z,w,d,a,y-.65,y+.05)}},ground.terrain)
  }
  if (buildings.some(o=>o.code==='052')) returnContacts(probe.contacts)
  if (buildings.some(o=>o.code==='053')) {
    pageWall(probe)
    pageUnits(probe,ground.terrain)
  }
  if (buildings.some(o=>o.code==='054')) {
    lloydShelter(probe,ground.terrain)
    bendSeats({...probe,bench(x,z,y,w,d,a){box(x,z,w,d,a,y-.65,y+.05)}},ground.terrain)
  }
  crossingPosts(probe,ground)
  athenaeumGate(probe,ground)
  gateVerge(probe,ground)
  for (const bounds of steeleWalkBoxes(ground(99,-75)+4.36)) box(...bounds)

  const gym=buildings.find(o=>o.code==='001')
  if (gym) {
    crossingRails(ground,box)
    brownSolids(gym.base,panel)
    fieldVerge(probe,ground)
    stopSolids(ground,box,circle)
    for (const {x,z,r,height,cap} of beacons) {
      const m = r * Math.SQRT1_2, y = ground(x,z)
      solid(x-m,x+m,z-m,z+m,y+height,y)
      // Even the corners of this square lie within the disk plus eye clearance.
      if (cap) solid(x-cap.r,x+cap.r,z-cap.r,z+cap.r,y+height,y+cap.bottom)
    }
  }
  eastPanels(solid,home.base)
  courtPanels(solid)
  // Inscribe each bollard within its round collision volume.
  for (const [x,z] of [...courtLights,...pageLights]) {
    const y = ground(x,z)
    solid(x-.074,x+.074,z-.074,z+.074,y+.885,y-.05)
  }
  for (const box of upperResidence) solid(...box,home.base+11.14+.45)
  solid(northLink[0],northLink[2],northLink[5],northLink[1],home.base+11.13)
  const [x,z,width,depth] = wings.find(([x])=>x===27.03)
  const { north,south,x:wall } = westRecess
  const cap = home.base+7.47
  solid(x-width/2,x+width/2,z-depth/2,north,cap)
  solid(wall,x+width/2,north,south,cap)
  solid(x-width/2,x+width/2,south,z+depth/2,cap)

  // Inscribe the wall under the slightly skewed front edge. The air
  // between the two lower bands remains open to the west walk.
  const { north:front, south:rear, soffit } = flemingPassage
  const [right,t] = house.p[14], [left,u] = house.p[15]
  const top = house.top+.45
  solid(left,right,Math.max(t,u),front,top)
  solid(left,right,rear,rear+.75,top)
  solid(left,right,front,rear,top,house.base+soffit)
  const broad=buildings.find(b => b.code==='096')
  if (broad) {
    broadPanels(solid,broad)
    // Stepped guard and the two measured faces behind the landing.
    for (const {x,z,w,d,top,bottom} of broadGuards)
      solid(x-w/2,x+w/2,z-d/2,z+d/2,top,bottom)
    const wing = broad.base + broad.h - 1 + .32 + .45
    const inset=(corner.depth+1)*.03/26.92 // west wall taper across this strip
    solid(corner.west+inset,corner.east,corner.wall,corner.wall+1,wing)
    solid(corner.east,corner.east+1,corner.north,corner.wall+1,wing)
  }
  const arms = buildings.find(b => b.code === '025')
  if (arms) armsPanels(solid,arms.p)
  return panels
}
