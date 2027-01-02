import { ardenBarrier } from '../world/other/wellness'
import { downsObstacle } from '../world/other/downs'
import { cahillBarrier } from '../world/kit/covered'
import { trunkBarrier } from '../world/grounds/campusTrees'
import { engineeringBarrier } from '../world/keck/keckEngineering'
import { gardenBarrier, gardenHedge } from '../world/grounds/gardenWalls'
import { yardBarrier } from '../world/north/northHolliston'
import { delMarBarrier } from '../world/delmar/delMar'
import { chemistryObstacle } from '../world/chemistry/chemistryCourt'
import { canopyBarrier } from '../world/chemistry/noyesNorth'
import { streetBarrier } from '../world/wilson/wilsonLabs'
import { churchBarrier } from '../world/chemistry/chemistry'
import { northWalkBarrier } from '../world/chen/chen'
import { mooreBedContact } from '../world/moore/mooreBedPlan'
import { mooreBarrier, mooreDoor } from '../world/moore/moore'
import { wilsonWall, seating as resnickTables } from '../world/resnick/resnickPlan'
import { broadPassage } from '../world/broad/broadEntrance'
import { broadBarrier, broadDoor } from '../world/broad/broadCafe'
import { auditoriumBarrier, deck as auditoriumDeck } from '../world/beckman/beckman'
import { terraceSeat, spaldingBarrier } from '../world/spalding/spalding'
import { belowReturn, overhead, westPlan } from './northLevels'
import { watsonObstacle } from '../world/watson/watson'
import { courtPost } from '../world/grounds/heartCourt'
import { frontageBarrier } from '../world/grounds/roadFronts'
import { libraryRail } from '../world/fairchild/libraryWalk'
import { averyBarrier } from '../world/avery/avery'
import { eastBarrier } from '../world/athenaeum/eastCourts'
import { courtObstruction } from '../world/houses/houseCourts'
import { labBarrier } from '../world/jorgensen/jorgensenEntry'
import { porticoPost } from '../world/houses/houseGalleries'
import { stairBarrier } from '../world/annenberg/annenberg'
import { alongPondWall } from '../world/grounds/lilyEntry'
import { wellBarrier } from '../world/other/labCourt'
import { courtBarrier } from '../world/athletics/athletics'
import { plazaBarrier } from '../world/grounds/plazas'
import { fieldBarrier } from '../world/athletics/fields'
import { mallBarrier } from '../world/hall/mall'
import { deckBarrier } from '../world/athletics/aquatics'
import { parkingBarrier } from '../world/grounds/parking'
import { tennisBarrier } from '../world/athletics/tennis'
import { glanvilleBarrier } from '../world/beckman/glanvillePlan'
import { inCatalina } from '../world/catalina/catalinaAccess'
import { tyreRadius, bikeRadius } from './motion'
// The flight camera has a metre of clearance below its eye and a short
// margin overhead. Test this entire vertical interval against measured
// solids. The building index also needs the eye itself for thin roofs.
export function flightBlocked(buildingAt, wet, ground, x, z, eye, from) {
  const hit = obstruction(buildingAt, wet, ground, x, z, eye - 1, false, false, undefined, eye + .37) ||
    buildingAt(x, z, eye) ||
    obstruction(buildingAt, wet, ground, x, z, eye + .25, false)
  // Check thin projecting metalwork if a single step can cross both
  // 12 cm clearance margins. The diagonal is only a test for sliding.
  if (hit || !from || (x !== from.x && z !== from.z) ||
      Math.max(Math.abs(x-from.x),Math.abs(z-from.z)) <= .24) return hit
  const u = (x + from.x) / 2, v = (z + from.z) / 2
  const mid = ground(u, v) + from.alt
  return buildingAt.roofContact?.(u,v,mid-1,mid+.37) !== undefined
}

// What stops a camera at this height. Everything solid does, but it may look
// in from beyond the walking boundary. Movement asks flightBlocked instead.
export const viewBlocked = (buildingAt, wet, ground, x, z, y, ignore) =>
  obstruction(buildingAt, wet, ground, x, z, y, false, false, undefined, undefined, ignore, false, true)

// Grounded queries reserve the rider's full height under covered walks.
// A wheel checks the actual ends of the bike, so don't expand its clearance
// by the full bike length a second time. Camera probes use absolute height.
// ignore names contact shapes to leave out, for a view that may pass
// through open ironwork a walker cannot.
// shared keeps a rider as far from buildings as the room's own map does.
// view is a camera rather than a traveller, as in viewBlocked.
export function obstruction(buildingAt, wet, ground, x, z, y, bike, wheel = false, buildingPad, ceiling, ignore, shared = false, view = false) {
  const floor = ground(x, z)
  const height = y === undefined ? 0 : y - floor
  const bottom = y ?? floor
  const top = y === undefined ? floor + (wheel ? .74 : bike ? 2.1 : 1.86) : (ceiling ?? y + .12)
  // Vertical flight probes and lateral movement need the same overhead
  // clearance. The horizontal margin also prevents a .38 m flight step
  // from skipping an 18 cm equipment screen.
  if (y !== undefined && buildingAt.roofContact?.(x,z,bottom,top) !== undefined) return true
  const radius = wheel ? tyreRadius : bike ? bikeRadius : .22
  // The baked pavement index also queries the last four solid treads.
  // Let wheels on these steps meet the next one, keeping its underside
  // solid for the lower entrance, camera rays and passing flyers.
  if(y===undefined && ground.engineeringDeck && belowReturn(x,z) &&
      floor>=ground.engineeringDeck.base+2)
    ignore=overhead
  // Use the walking and riding radii in narrow South House doorways
  // and covered galleries. Keep the wider cart envelope.
  // The screened link behind Bechtel's north landing has physical guards.
  // A wider building margin would trap a walker under its first deck.
  const narrow = broadPassage(x,z) ||
    (x> -215 && x< -210 && z>60 && z<69) ||
    (x>125.7 && x<138.96 && z> -33 && z< -30) || (x>199 && x<204.3 && z> -193.6 && z< -186.2) ||
    // Keep the walk along Tolman–Bacher open under the ends of the tiles.
    (x> -91.25 && x< -89.6 && z> -236.72 && z< -228.45) ||
    (x> -20 && x< -18.69 && z>145.13 && z<147.19) ||
    (x> -216.65 && x< -209 && z>74.32 && z<77.12) ||
    (x>316.25 && x<325.72 && z>113.44 && z<118.84) ||
    (x>71.79 && x<77.5 && z> -324.65 && z< -319.4) ||
    (x>35.5 && x<58 && z> -290.5 && z< -285.9) ||
    (x>167 && x<274 && z>102.5 && z<(x>261?139:110)) ||
    (x>35.9 && x<75.85 && z> -217.1 && z< -212.5) ||
    (Math.abs(x - mooreDoor.x) < 2.3 && z > -230 && z < -227.3) ||
    (x> -80 && x< -54 && z>226 && z<232.1)
  // A rider only needs the width of the bars. The wheels check their own ends.
  // Keep the old sash depth plus a body radius along Avery's covered
  // walk. The general wall margin would close the passage at each pier.
  const westArcade = x > 146.25 && x < 147.86 && z > -293.94 && z < -277.55
  // At Bechtel, keep the walking margin between the west residence and
  // the Moore pier. Narrowing here alone opens a slit through the planting.
  const planting = x >= westPlan.right && x <= westPlan.east && z > westPlan.back && z <= -277.52
  // On foot at Broad allow the projected pull (26 cm along the world
  // axes on the angled leaves) and body radius.
  // Retain the regular setbacks for vehicles and for the service counter.
  const cafeEntry = !bike && y === undefined && Math.abs(x - broadDoor[0]) < 1.18 &&
    z < broadDoor[1] && z > broadDoor[1] - 1.6
  const clearance = buildingPad ?? (wheel || narrow || inCatalina(x,z) ? radius :
    cafeEntry ? .26 + radius : westArcade ? .54 : bike && !shared && !planting ? .42 : .82)
  return (
    ground.solids?.hits(x, z, radius, bottom, top) ||
    ground.contacts?.hits(x, z, radius, bottom, top, ignore) ||
    ardenBarrier(x,z,height,bike?bikeRadius:.22) ||
    downsObstacle(x,z,height,bike?bikeRadius:.22) ||
    spaldingBarrier(x,z,height,bike?bikeRadius:.22) ||
    cahillBarrier(x,z,y,bike?bikeRadius:.22) ||
    yardBarrier(x,z,height,bike?bikeRadius:.22) ||
    delMarBarrier(x,z,height,bike?bikeRadius:.22) ||
    // The walking boundary is invisible. It holds travellers, not a view.
    (!view && (Math.abs(x) > 495 || z > 561 || z < -575)) ||
    (height<.96 && x< -229 && z> -113 && z< -101 && wilsonWall(x,z,bike?bikeRadius:.22)) ||
    glanvilleBarrier(x, z, height, radius) ||
    northWalkBarrier(x,z,height,bike ? bikeRadius : .22) ||
    mooreBarrier(x,z,height,radius) ||
    mooreBedContact(x,z,bottom,top,radius) ||
    broadBarrier(x,z,height,bike ? bikeRadius : .22) ||
    auditoriumBarrier(x,z,bottom-auditoriumDeck,radius,top-auditoriumDeck) ||
    terraceSeat(x,z,height,bike ? bikeRadius : .22) ||
    watsonObstacle(x,z,height,bike ? bikeRadius : .22,floor,top) ||
    courtPost(x,z,height,bike?bikeRadius:.22) ||
    (height<.6 && Math.hypot(x+154,z+229)<(bike?3.02:2.88)) ||
    (height<1.7 && x>31.7 && x<34.32 && [1.28,4].some(d=>Math.abs(Math.abs(z-39.27)-d)<(bike?bikeRadius:.23))) ||
    (height < .92 && x > -172 && x < -162 && z > -85 && z < -72 &&
      resnickTables.some(([a,c]) => (x-a)**2+(z-c)**2 < (bike ? 1.39 : 1.25)**2)) ||
    frontageBarrier(x,z,height,bike?bikeRadius:.22,ground) ||
    libraryRail(x,z,height,bike?bikeRadius:.22) ||
    (height < 1 && churchBarrier(x,z,bike ? bikeRadius : .22)) ||
    eastBarrier(x,z,height,bike ? bikeRadius : .22) ||
    averyBarrier(x,z,height,bike ? bikeRadius : .22) ||
    courtObstruction(x,z,height,bike ? bikeRadius : .22,bottom,y === undefined || !ground.contacts?.contactTop) ||
    (height < 3.3 && porticoPost(x,z,radius,height)) ||
    (y === undefined && stairBarrier(x,z)) ||
    trunkBarrier(x,z,height,bike ? bikeRadius : .23) ||
    engineeringBarrier(x,z,height,bike ? bikeRadius : .23) ||
    (y === undefined && labBarrier(x,z,bike ? bikeRadius : .23)) ||
    // The lower stairs beside the lily pond have a continuous raised
    // wall with its own collision. Reserve the actual axle and rider widths.
    (y === undefined && wet(x, z, wheel || (bike && alongPondWall(x,z)) ? radius : bike ? bikeRadius : .23)) ||
    (height < 1.05 && ground.railBlocked?.(x, z, radius)) ||
    plazaBarrier(x, z, height, bike ? bikeRadius : 0.22) ||
    courtBarrier(x, z, height, bike ? bikeRadius : 0.22, top - floor) ||
    fieldBarrier(x, z, height, bike ? bikeRadius : 0.24) ||
    chemistryObstacle(x,z,height,bike?bikeRadius:.22) ||
    // Above the ground Noyes' slab and fittings are absolute solids.
    (y === undefined && canopyBarrier(x,z,height,bike?bikeRadius:.22)) ||
    streetBarrier(x,z,height,bike?bikeRadius:.22) ||
    gardenBarrier(x,z,height,bike?bikeRadius:.23) ||
    // Anyone on the ground stays out of the leaves. Views have their own
    // screen, which leaves the seat built into the wall looking out.
    (y === undefined && gardenHedge(x,z,bike?bikeRadius:.23)) ||
    wellBarrier(x,z,height,bike?bikeRadius:.23,bottom,top) ||
    mallBarrier(x, z, height, bike ? bikeRadius : 0.23, y, y===undefined ? undefined : top) ||
    deckBarrier(x, z, height, bike ? bikeRadius : 0.28, y === undefined) ||
    parkingBarrier(x, z, height, bike ? bikeRadius : 0.27) ||
    tennisBarrier(x, z, height) ||
    buildingAt(x, z, y ?? top) ||
    (y === undefined &&
      (buildingAt(x + clearance, z, top) || buildingAt(x - clearance, z, top) ||
       buildingAt(x, z + clearance, top) || buildingAt(x, z - clearance, top)))
  )
}
