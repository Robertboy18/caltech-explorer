// The metre grid takes the lowest of four corners to keep tight lanes
// open. Retain the thin edges it would lose as [west,east,north,south,
// bottom,top] in world metres. The room needs no renderer imports.
import { galleryGuards } from '../src/world/hall/galleryGuards.js'
import { haleSolid } from '../src/world/hall/galleryPlan.js'
import { muddVolumes } from '../src/world/mudd/muddRoof.js'
import { northLink, upperResidence, westRecess, wings } from '../src/world/bechtel/pavilionPlan.js'
import { powellTree } from '../src/world/grounds/powellLawn.js'
import { storeTrees } from '../src/world/hameetman/hameetmanWalk.js'
import { arcadeRails } from '../src/world/athenaeum/arcadeRails.js'
import { arcadeRamp, arcadeCeiling } from '../src/world/athenaeum/arcadeRamp.js'
import { terraceFlight } from '../src/world/athenaeum/terraceFlight.js'
import { lowBorders } from '../src/world/athenaeum/pavilionBeds.js'
import { pavilionWalls } from '../src/world/athenaeum/terracePavilion.js'
import { gardenUrns } from '../src/world/athenaeum/gardenUrns.js'
import { hedges, tables, shadeBases, patioCanopy } from '../src/world/athenaeum/diningPatio.js'
import { keckBeds, keckRacks } from '../src/world/keck/keckBeds.js'
import { returnContacts } from '../src/world/browne/browneReturn.js'
import { pageUnits, pageWall, lloydShelter } from '../src/world/houses/northShelters.js'
import { ledge } from '../src/world/houses/northHouseRoofs.js'
import { connector as blacker, lipSpan } from '../src/world/houses/blackerRoof.js'
import { services } from '../src/world/athenaeum/studentServicesPlan.js'
import { eaves as fireEaves, fireStationContacts, soffit as fireSoffit } from '../src/world/north/fireRoof.js'
import { oak, lindeCourtGarden } from '../src/world/linde/lindeOak.js'
import { lindeBench } from '../src/world/linde/lindeBench.js'
import { lindePanels } from '../src/world/linde/lindeSigns.js'
import { bendSeats } from '../src/world/grounds/bendSeats.js'
import { keckSeats } from '../src/world/keck/keckSeats.js'
import { labApproaches } from '../src/world/other/labStoops.js'
import { crossingRails } from '../src/world/athletics/tennisCrossing.js'
import { brownSolids } from '../src/world/athletics/brownBays.js'
import { nameWall } from '../src/world/athletics/brownName.js'
import { stopSolids } from '../src/world/athletics/tennisVerge.js'
import { poolWalk } from '../src/world/athletics/poolWalk.js'
import { railPanels } from '../src/world/athletics/poolRail.js'
import { fieldVerge } from '../src/world/athletics/fieldGarden.js'
import { crossingPosts } from '../src/world/grounds/crossingSignals.js'
import { gateVerge } from '../src/world/athenaeum/gateVerge.js'
import { athenaeumGate } from '../src/world/athenaeum/athenaeumGate.js'
import { steeleWalkBoxes } from '../src/world/steele/steeleWalk.js'
import { beacons } from '../src/world/athletics/fieldBeacons.js'
import { courtLights, pageLights } from '../src/world/hameetman/diningStair.js'
import { courtPanels } from '../src/world/hameetman/courtGuard.js'
import { eastPanels } from '../src/world/bechtel/mooreLinkPlan.js'
import { broadGuards, corner } from '../src/world/broad/broadLanding.js'
import { broadPanels } from '../src/world/broad/broadEntrance.js'
import { armsPanels } from '../src/world/arms/armsRoof.js'
import { flemingPassage } from '../src/world/houses/southHouses.js'
import { porch, signPier, westCanopy } from '../src/world/browne/brownePlan.js'
import { PAGE_AWNING, pageCenter, pageAwningY } from '../src/world/page/pageAwning.js'
import { porchDeck, porchSlabs, soffit as porchSoffit } from '../src/world/houses/northPorch.js'
import { libraryArch, libraryOrigin, libraryOverhangs, westFloor } from '../src/world/fairchild/fairchildPlan.js'
import { labProjections, copingReach, guggenheimRear } from '../src/world/galcit/flightLabPlan.js'
import { keckPanels } from '../src/world/kit/labOverhangs.js'
import { barnSolids } from '../src/world/athletics/barnPlan.js'
import { courtSolids } from '../src/world/athletics/athleticsWalk.js'
import { driveSolids } from '../src/world/athletics/parkingDrive.js'
import { stairPanels } from '../src/world/athletics/fieldStairPlan.js'
import { chenPanel } from '../src/world/wilson/wilsonMarkers.js'
import { downsProjections } from '../src/world/other/downsLevels.js'
import * as noyesRoofs from '../src/world/chemistry/noyesLevels.js'

// The four metre-grid corners see the adjoining lab and the equipment
// box but miss the lower strip between them. Sample that strip once per
// full cell. Keep the deck and both higher volumes solid in those cells.
function rearStrip(solid, refine) {
  const { joint, deck, main, rim, unit } = guggenheimRear
  const [left, north, right, south, top] = unit
  const l = Math.ceil(left), r = Math.floor(right)
  const z = Math.floor(north), edge = joint + copingReach
  const gap = (edge + north) / 2
  for (let x = l; x < r; x++) refine?.(x, z, gap)
  solid(l, r, z, z + 1, deck + .45)
  solid(l, r, z, edge, main + .45, deck)
  solid(l, r, joint - copingReach, edge, rim + .45, main)
  solid(left, right, north, south, top + .45, deck)
}

export function flightPanels(buildings, ground, refine) {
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
  chenPanel(solid,ground)
  const probe={box(){},cyl(){},quad(){},contacts:{box,circle}}
  // A narrow core inside the swept radius of both curved trunks.
  for (const [x,z,h] of storeTrees) {
    const y = ground(x,z)
    circle(x,z,.16,y-.15,y+.8*h)
  }
  // Inscribe a core inside the conifer trunk, clear of the open bank.
  if (buildings.some(o=>o.code==='079')) {
    const { x, z, height, spread } = powellTree
    const y = ground(x,z)
    circle(x,z,.0189*height*spread,y-.24,y+height*.84)
  }
  if(buildings.some(o=>o.code==='024')){
    lindePanels(ground,box)
    lindeCourtGarden(probe,ground.terrain)
    lindeBench({...probe,bench(x,z,y,w,d,a){box(x,z,w,d,a,y-.65,y+.05)}},ground.terrain)
    // The measured 13 m tree uses a 28 cm contact radius at its trunk.
    const y=ground(oak.x,oak.z)
    circle(oak.x,oak.z,.28,y-.4,y+9.76)
  }
  const club=buildings.find(o=>o.code==='061')
  if (club) {
    arcadeRails(probe)
    arcadeRamp({...probe,contacts:{box:(x,z,w,d,a,lo,hi)=>box(x,z,w,d,a,lo-.12,hi)}})
    arcadeCeiling(solid,club.top+.45)
    // Inscribe a straight core. The low forked olive has no cylindrical trunk.
    for (const [x,z,,h,,,form,spread] of patioCanopy) {
      if (form==='olive') continue
      const y=ground(x,z)
      const r=h*spread*(form ? .0189 : .024)
      circle(x,z,r,y,y+h*(form ? .84 : .73))
    }
    circle(300.38,82.94,.35,ground(300.38,82.94),2.1)
    terraceFlight({...probe,tread(){},steps:{solids:{box,wall:box}}})
    pavilionWalls(box)
    lowBorders(probe)
    gardenUrns({...probe,shape(){}})
    shadeBases(ground,circle)
    // Inscribe the patio barriers. Stay below the lowest adjacent grade
    // where the path turns down toward the west garden.
    for (const [x,z,X,Z] of hedges) {
      const low=Math.min(ground(x,z),ground(X,Z),ground((x+X)/2,(z+Z)/2))
      solid(x-.45,X+.45,z-.45,Z+.45,low+2)
    }
    solid(282,283.5,63.9,64.02,ground(282,63.2)+1.63)
    for(const [x,z] of tables)circle(x,z,1.36,ground(x,z)-.04,ground(x,z)+.96)
  }
  // Leave space beneath South Mudd's frame. The shared flight test
  // samples the head at +.25 where the browser reaches +.37.
  if (buildings.some(o=>o.code==='021')) {
    for (const [l,r,t,b,cap,base] of muddVolumes)
      solid(l-.12,r+.12,t-.12,b+.12,cap+.45,base-.12)
  }
  if (buildings.some(o=>o.code==='041')) {
    // The landing and rails were built from bare terrain. A second pass
    // using the finished tread tops would add the climb twice.
    labApproaches({box(){},tread(){},steps:{add(){},solids:{box,wall:box}}},ground.terrain)
  }
  if (buildings.some(o=>o.code==='043')) {
    libraryOverhangs(box)
    // A flat survey may close the crown but never fill the haunches.
    const { x, depth, radius, spring, rise, head } = libraryArch
    panel(x+depth/2,libraryOrigin.z,depth,2*radius,westFloor+spring+rise,westFloor+head)
  }
  if (buildings.some(o=>o.code==='045')) {
    labProjections({wall:box,box,circle},ground.terrain)
    rearStrip(solid,refine)
  }
  const keck=buildings.find(o=>o.code==='078')
  if (keck) {
    keckPanels(solid,keck.base)
    keckBeds(probe,ground.terrain)
    keckRacks(probe,ground.terrain)
    keckSeats({...probe,bench(x,z,y,w,d,a){box(x,z,w,d,a,y-.65,y+.05)}},ground.terrain)
  }
  const browne=buildings.find(o=>o.code==='052')
  if (browne) {
    returnContacts(probe.contacts)
    box(...westCanopy)
    // Keep the high L-shaped soffit. The lower sign pier is solid down
    // to grade, so its sloping roof already comes from the metre grid.
    solid(porch.left,signPier.left,porch.north,porch.south,browne.top+.45,porch.sill)
    solid(signPier.left,porch.right,signPier.back,porch.south,browne.top+.45,porch.sill)
  }
  if (buildings.some(o=>o.code==='053')) {
    for (const bounds of porchSlabs) solid(...bounds,porchDeck,porchSoffit)
    // Narrow slices follow the pitch, leaving the landing beneath open.
    const { width, front, back, thickness } = PAGE_AWNING
    const dz=(front.z-back.z)/6
    for (let i=0; i<6; i++) {
      const z=back.z+(i+.5)*dz, y=pageAwningY(z)
      panel(pageCenter,z,width,dz,y-thickness/2,y+thickness/2)
    }
    pageWall(probe)
    pageUnits(probe,ground.terrain)
  }
  if (buildings.some(o=>o.code==='054')) {
    // The low roof's ledge, with the eye radius and camera margins.
    const [l,t,r,d] = ledge.rect
    solid(l-.215,r+.215,t-.215,d+.215,ledge.top+.45,ledge.bottom-.12)
    lloydShelter(probe,ground.terrain)
    bendSeats({...probe,bench(x,z,y,w,d,a){box(x,z,w,d,a,y-.65,y+.05)}},ground.terrain)
  }
  if (buildings.some(o=>o.code==='060')) {
    // Thin slices follow the pitch of both overhangs, outside the walls.
    const { left, right, north, south, lipNorth, lipSouth } = blacker
    for (const [t,d,outer] of [[lipNorth,north,0],[south,lipSouth,2]])
      for (let i=0;i<3;i++) {
        const pad=i===outer ? .215 : 0
        const a=t+(d-t)*i/3-(outer ? 0 : pad), c=t+(d-t)*(i+1)/3+(outer ? pad : 0)
        // Stay inside what the browser blocks all along the slice.
        const [under,level]=[a,c].map(z=>lipSpan(z,[t,d])).reduce(
          ([u,v],[y,w])=>[Math.max(u,y),Math.min(v,w)],[-Infinity,Infinity])
        solid(left-.215,right+.215,a,c,level+.45,under-.12)
      }
  }
  if (buildings.some(o=>o.code==='086')) {
    // The open canopy over the west door, and the thin rooftop screens.
    for (const { rect:[l,t,r,d], bottom, top } of [services.canopy,...services.screens])
      solid(l-.115,r+.115,t-.115,d+.115,top,bottom-.12)
  }
  if (buildings.some(o=>o.code==='290')) {
    // The fire station's eaves overhang its walls, and its canopy stands west.
    for (const { left, right, north, south, top } of fireEaves)
      solid(left-.115,right+.115,north-.115,south+.115,top+.45,fireSoffit-.12)
    fireStationContacts(probe.contacts,ground(279,-408))
  }
  crossingPosts(probe,ground)
  athenaeumGate(probe,ground)
  gateVerge(probe,ground)
  for (const bounds of steeleWalkBoxes(ground(99,-75)+4.36)) box(...bounds)

  const gym=buildings.find(o=>o.code==='001')
  if (gym) {
    crossingRails(ground,box)
    brownSolids(gym.base,panel)
    nameWall(gym.base,panel)
    fieldVerge(probe,ground)
    railPanels(panel)
    poolWalk(probe,ground)
    courtSolids(ground,box)
    stairPanels(box)
    driveSolids(box)
    // The Barn follows the track, just under one degree off axis. Tile
    // the thin sides instead of bounding the whole face across a door.
    barnSolids((x,z,w,d,a,lo,hi)=>{
      if (!a) return panel(x,z,w,d,lo,hi)
      const c=Math.cos(a), s=Math.sin(a)
      const nx=Math.ceil(w/4), nz=Math.ceil(d/4)
      for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
        const u=((i+.5)/nx-.5)*w, v=((j+.5)/nz-.5)*d
        panel(x+u*c+v*s,z-u*s+v*c,w/nx,d/nz,lo,hi)
      }
    })
    stopSolids(ground,box,circle)
    for (const {x,z,r,height,cap} of beacons) {
      const m = r * Math.SQRT1_2, y = ground(x,z)
      solid(x-m,x+m,z-m,z+m,y+height,y)
      // Even the corners of this square lie within the disk plus eye clearance.
      if (cap) solid(x-cap.r,x+cap.r,z-cap.r,z+cap.r,y+height,y+cap.bottom)
    }
  }
  eastPanels(solid,home.base)
  galleryGuards({beam(){},steps:{solids:{box}}})
  haleSolid(box)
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
  // Downs' upper bays and glazed link stand over ground the metre grid reads
  // as open. Thin sills and coping stay with the browser.
  const downs = buildings.find(b => b.code === '047')
  if (downs?.base !== undefined)
    for (const {west,east,north,south,bottom,top,room} of downsProjections(downs))
      if (room) solid(west,east,north,south,top,bottom)
  // Noyes' entrance slab and the crown over its court sit above open ground.
  const noyes = buildings.find(b => b.code === '072')
  if (noyes?.base !== undefined) {
    const { west, east, lowLevel, slab, step, flare, archSpring, flareTop } = noyesRoofs
    const level = noyes.base + lowLevel
    solid(west,east,-113.25,step,level,level-slab)
    solid(flare.wall,east,step,-77.35,level,level-slab)
    solid(flare.wall,flare.east,step,flare.south,flareTop(flare.wall),noyes.base+archSpring)
  }
  const arms = buildings.find(b => b.code === '025')
  if (arms) armsPanels(solid,arms.p)
  return panels
}
