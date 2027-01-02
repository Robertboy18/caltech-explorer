import { galleryContact, underGallery } from '../world/hall/galleryPlan'
import { synchrotronHeight, serviceProjection } from '../world/other/synchrotronWing'
import { pavilionContact } from '../world/athletics/northFieldPlan'
import { underPortal, portalRoof, portalHit } from '../world/jorgensen/jorgensenPlan'
import { entryRecess } from '../world/moore/mooreSouthPlan'
import { mooreHeight, mooreOverhang } from '../world/moore/mooreRoof'
import { schlingerAwning } from '../world/chemistry/schlingerEntry'
import { labOverhang } from '../world/kit/labOverhangs'
import { auditoriumSolid, auditoriumTop, drum, drumLimits, eaveClearance } from '../world/beckman/auditoriumPlan'
import { northHeight } from '../world/north/northRoofs'
import { loungeWest, loungeEast, loungeHeight, hallHeight, inset, plant } from '../world/dabney/dabneyPlan'
import { westPlan } from './northLevels'
import { centerRoof, centerTower } from '../world/hameetman/hameetmanRoof'
import { eastContact, eastHeight } from '../world/bechtel/mooreLinkPlan'
import { equipmentHeight } from '../world/bechtel/bechtelRoofPlan'
import { flightLabHeight, labCoping } from '../world/galcit/flightLabPlan'
import { averyCap, apronBase, crossesAvery } from '../world/avery/averyBay'
import { spaldingContact, spaldingHeight, terraceSeat, canopyHeight as terraceHeight } from '../world/spalding/spaldingPlan'
import { inside, bounds } from '../engine/polygons'
import { coversLobby, lobbyObstacle, roof as watsonRoof } from '../world/watson/watsonPlan'
import { hallRoof as pavilionLid, gate, westRecess, upperResidence, northLink } from '../world/bechtel/pavilionPlan'
import { hallRoof, hallOverhang, hallCanopy } from '../world/hall/hallPlan'
import { libraryCuts, libraryHeight } from '../world/fairchild/fairchildRoof'
import { portalCap, bridgeHeight, bridgeSash, towerLip, onLindePorch, westWall, porchTop, towerTop, lindeFace } from '../world/bridge/bridgePlan'
import { underReturn } from '../world/athenaeum/arcadeRamp'
import { gardenCeiling, underDrive } from '../world/athenaeum/athenaeumPlan'
import { hedgeHeight, plazaBarrier } from '../world/hameetman/courtGuard'
import { gymHeight } from '../world/braun/braunPlan'
export { inside, bounds }
import { garageHeight } from '../world/holliston/hollistonDeck'
import { crossesShop, shopHeight } from '../world/shops/shopPlan'
import { muddContact, muddHeight, muddSections } from '../world/mudd/muddRoof'
import { crossesPlant, crossesSections, plantRoof } from '../world/wilson/utilityPlan'
import { belowGallery, wingRoof } from '../world/catalina/catalinaPlan'
import { cahillRoof, cahillBase } from '../world/cahill/cahillPlan'
import {
  crossesSlab, powellHeight, powellLimits, powellProjection, powellSections, powellSolid,
} from '../world/wilson/powellPlan'
import {
  downsContact, downsHeights, downsHit, downsLimits, downsRoof, downsSections,
} from '../world/other/downsLevels'
import {
  noyesContact, noyesHeight, noyesHeights, noyesLimits, noyesSections, noyesSolid,
} from '../world/chemistry/noyesLevels'
import { aboveServiceWing, crossesHall, deckHeight, inSlab, service } from '../world/baxter/mallDecks'
import { instituteHeight, inEave } from '../world/beckman/instituteRoof'
import { wellContact, wellHeight, wellSections } from '../world/beckman/instituteWells'
import { abovePorch, browneHeight } from '../world/browne/brownePlan'
import { hoodHeight, broadContact } from '../world/broad/broadEntrance'
import { broadOpen, broadRoof, broadSolid } from '../world/broad/broadCenter'
import { broadFloor } from '../world/broad/broadCafe'
import { carportOpen } from '../world/delmar/delMar'
import { aboveNoyesWing, canopyHeight } from '../world/chemistry/noyesNorth'
import { chenOpen } from '../world/chen/chenPlan'
import { resnickOpen, southEntry, westGlass } from '../world/resnick/resnickPlan'
import { floorSolid } from '../world/kit/covered'
import { belowLink } from '../world/grounds/connectors'
import { underCalder } from '../world/chemistry/calder'
import { stairBay } from '../world/annenberg/annenberg'
import { cloisterHeight, belowCloisterRoof } from '../world/houses/cloister'
import { eastEave, eastRoof } from '../world/houses/ricketts'
import { galleryAt, galleryTop, galleryReturn } from '../world/houses/houseGalleries'
import { southPassage } from '../world/houses/southHouses'
import { hallContact } from '../world/hall/hallArcades'
import { westGateRoof, wilsonContact } from '../world/wilson/wilsonGate'
import { armsHeight, armsTrim } from '../world/arms/armsRoof'
import {
  capRect, crossesLedge, hasNorthEnd, northLedge, northRoofHeight,
} from '../world/houses/northHouseRoofs'
import { houseRoofHeight, houseRoofLines } from '../world/houses/tileRoofs'
import { blackerLip, crossesLip } from '../world/houses/blackerRoof'
import { galleryOpen } from '../world/other/labCourt'
import { fitzhughHeight } from '../world/wilson/fitzhughGables'
import { crossesServices, servicesContact, servicesHeight } from '../world/athenaeum/studentServicesPlan'
import {
  crossesFire, fireContact, fireHeight, limits as fireLimits, soffit as fireSoffit,
} from '../world/north/fireRoof'
export function local(lat, lon) {
  return [(lon + 118.1253) * 92240, (34.1377 - lat) * 110935]
}
export function sample({ h, n, step }, x, z) {
  const a = Math.max(0, Math.min(2 * n - 0.0001, n + x / step)),
    b = Math.max(0, Math.min(2 * n - 0.0001, n + z / step))
  const i = Math.floor(a),
    j = Math.floor(b),
    w = 2 * n + 1,
    k = j * w + i,
    u = a - i,
    v = b - j
  return (
    (1 - v) * (h[k] * (1 - u) + h[k + 1] * u) +
    v * (h[k + w] * (1 - u) + h[k + w + 1] * u)
  )
}

// Retain contact with the Float32 corners of the side walls.
function inWestRecess(x,z) {
  const pad = .00002
  return x >= 18.4 && x < westRecess.x - pad &&
    z > westRecess.north + pad && z < westRecess.south - pad
}

// The drawn masses meet at a square corner. Include the slight skew
// of the surveyed outline on either side in the same two-storey band.
function westResidence(x,z) {
  return x >= 18.41 && x <= 55.98 && z <= -278.02 &&
    z >= (x <= 35.77 ? -318.76 : -287.62) && !inWestRecess(x,z)
}

// The camera and the horizontal collision probe must agree at roof steps.
// Allow clearance above the local wing without jumping to the main ridge.
export function roofAt(b, x, z, eye) {
  // Unplaced survey records have no datum to measure the tiles from.
  if (hasNorthEnd(b.code) && b.base !== undefined) return northRoofHeight(b,x,z)
  if (b.code === '060' && b.base !== undefined)
    return Math.max(b.base+b.h, houseRoofHeight(b,x,z) ?? -Infinity)
  if (b.fitzhugh) return fitzhughHeight(b.fitzhugh,x,z) ?? b.top
  if (b.code === '086') return servicesHeight(x,z) ?? b.top
  if (b.code === '290') return fireHeight(x,z) ?? b.top
  if (b.code === '021') return muddHeight(b,x,z,eye)
  if (b.code === '025') return armsHeight(b.p,x,z)
  if (b.code === '006') return spaldingHeight(b,x,z,eye)
  if (b.code === '040') {
    if (x>loungeEast) return b.base + 4.8
    if (x>=loungeWest && z>=46.51 && z<=56.63) return loungeHeight(z)
    if (x<loungeWest) return hallHeight(b.p,x,z)
  }
  if (b.code === '049') return synchrotronHeight(x,z)
  if (b.code === '093') return mooreHeight(x,z)
  if (b.code === '033E') return bridgeHeight(b,x,z)
  if (b.code === '037' && onLindePorch(x,z)) return porchTop
  if (b.code === '091') return auditoriumTop(x,z)
  if (b.northRoof) return northHeight(b.northRoof,x,z) ?? b.northRoof.bottom
  if (b.code === '014') {
    const outer = eastHeight(x,z)
    if (outer !== undefined) return b.base + outer
    const equipment = equipmentHeight(b.equipment,x,z)
    if (equipment !== undefined) return b.base + equipment
    if (westResidence(x,z)) return b.base + 7.47
    if (x >= 56.89 && x < 100.46 && z >= -300.26) return b.base + 5.52
    return b.base + 11.14
  }
  if (b.code === '099') return averyCap(x,z) ?? b.top
  if (b.code === '043') return libraryHeight(x,z)
  if (b.code === '032') return hallRoof(b,x,z)
  if (b.code === '027' && x< -212.18) return westGateRoof(b,x,z)
  if (b.code === '003') return gymHeight(b,x,z)
  if (b.lab) return flightLabHeight(b.lab,x,z)
  if (b.utility) return plantRoof(x, z, eye)
  if (b.shop) return shopHeight(b.shop,x,z)
  if (b.truss) return garageHeight(x,z)
  if (b.catalina) return b.base + wingRoof(b.catalina,x,z)
  if (b.code === '017') return cahillRoof(x,z)
  if (b.mall) return deckHeight(b,x,z,eye)
  if (b.code === '057'||b.code==='059') {
    const g=galleryAt(b.code,x)
    if(g && galleryReturn(g,x,z))return b.base+7.945
    const h=g&&galleryTop(g,z)
    if (h!=null) return h
  }
  if (b.code === '059') {
    if(belowCloisterRoof(x,z))return b.base+cloisterHeight(z)
    const h=eastRoof(x,z)
    if(h!=null)return h
  }
  if (b.code === '052') return browneHeight(x, z)
  if (b.code === '074') return instituteHeight(b,x,z)
  if (b.code === '079') return powellHeight(x,z)
  if (b.code === '047') return downsRoof(b,x,z)
  if (b.code === '072') return noyesHeight(b.base,x,z)
  if (b.code === '080' && z> -44.22) return portalRoof
  if (b.code === '096') return broadRoof(b,x,z)
  if (b.code === '022') return b.base + (z >= 494 ? 3.8 : 9.1)
  if (b.code === '051') return b.base + centerRoof(x,z)
  if (b.code === '001' && (x < -80.32 || x > -39.48 || z < 420.5 || z > 450.5)) {
    return b.base + (Math.abs(x+96)<10.2 && Math.abs(z-431)<10.2 ? 5.36 : 3.68)
  }
  return b.top
}
// A footprint can contain both open air and an overhead storey. Preserve
// roof clearance on top without pulling a low flight out of an arch.
export function settledAltitude(buildingAt, ground, { x, z, alt }) {
  const base = ground(x,z), eye = base + alt
  const clear = eaveClearance(x,z,eye)
  if (clear !== undefined && buildingAt(drum.x,drum.z)?.code==='091') return clear-base
  // Stored flyovers must also clear objects outside the building index.
  // Use the same vertical interval and radius as flightBlocked for those.
  const projection = (y, bottom = y-2) => buildingAt.roofContact?.(x,z,bottom,y+.37,base) ??
    wilsonContact(x,z,y-base-1,.23,y-1,y+.37) ??
    hallContact(x,z,y-base-1,.23,y-1,y+.37) ??
    galleryContact(x,z,y,base) ??
    // Use the same low barriers as flightBlocked. A stale link between
    // the chairs can overlap the table guard beneath an umbrella.
    (plazaBarrier(x,z,y-1-base,.22) ? base+hedgeHeight : undefined) ??
    (terraceSeat(x,z,y-base-1,.22) ? base+terraceHeight : undefined) ??
    ground.solids?.contactTop?.(x,z,.22,y-1,y+.37) ??
    ground.contacts?.contactTop?.(x,z,.22,y-1,y+.37)
  let roof = projection(eye)
  if (roof !== undefined) {
    // A two-metre reset above the bronze or ironwork can cross the
    // arch. Prefer the verified opening directly above the fixture.
    if (underGallery(x,z,roof) &&
        projection(roof+1.06,roof+.06) === undefined) return roof+1.06-base
    // A low canopy can overlap a taller wing. A reset must clear both
    // in one step, without pulling a safe low flight out of an arcade.
    // The eye can clear the next lip while the lower probe still hits it.
    const upper = buildingAt(x,z,roof+2)
    const wing = upper || buildingAt(x,z,roof+1)
    if (wing) roof = Math.max(roof,roofAt(wing,x,z,roof+(upper ? 2 : 1)))
  } else {
    // Above an open arcade the ground-level lookup can be empty even
    // while the camera's lower probe is still inside its upper storey.
    // At Browne the upper flight probe can reach the transom before the eye.
    const solid = buildingAt(x,z,eye) || buildingAt(x,z,eye-1) ||
      (abovePorch(x,z,eye+.25) && buildingAt(x,z,eye+.25))
    const overhead = solid || buildingAt(x,z)
    if (!overhead) return alt
    roof = roofAt(overhead,x,z,eye)
    // The highest point of South Mudd is a suspended shroud. A clear
    // saved flight can pass on either side of it, including just above.
    if (!solid && (eye < roof || overhead.code === '021')) return alt
    // Touching the top of a lower wing is already clear. Its main
    // roof may be several floors above the local flight path. Catalina's
    // sloping shingles still need the two-metre clearance beside a stack.
    if (!solid && !overhead.catalina && roof < overhead.top && eye >= roof + 1) return alt
  }
  // Exact contact can still hide a taller projection in the stack.
  if (roof + 2 < eye) return alt
  // A reset above a canopy can meet a balcony, then a window pier.
  // Reuse the exact top. Subtracting two from the next eye position
  // can round back inside that very same blade and hide the one above.
  // Schlinger's low return can traverse nine layers. Bound malformed data.
  for (let i=0;i<12;i++) {
    const next = projection(roof + 2, roof)
    if (!(next > roof)) break
    roof = next
  }
  return roof + 2 <= eye ? alt : roof + 2 - base
}
export function occupied(bs, x, z, y = -Infinity) {
  // A continuous soffit shades the recessed porch. Only its west
  // pier, the timber returns and the door itself reach the pavement.
  if (x >= 56.89 && x <= 97.08 && z >= -300.26 && z <= -277.52) {
    const entry = bs.find(b => b.code === '014')
    if (entry) {
      const h = y - entry.base
      if (h >= 3.81 && h < 5.97 && inside(pavilionLid, x, z)) return entry
      if (h < 3.81 && z > -282.8 && x <= 64.41 &&
          (x <= 58.1 || z <= gate.z || (Math.abs(x-gate.x) >= 2.316 && z <= gate.z + .145))) return entry
    }
  }
  return bs.find((b) => {
    // Arms and West Bridge share this wall. The GIS rings leave a
    // 7 mm sliver where a descending camera could pass through both roofs.
    if (b.code === '033W' && x >= -106.83 && x <= -104.53 && z >= 127.33 && z < 127.34)
      return y < b.top + .45
    if (b.code === '033E') {
      if (y>=towerTop-.48 && towerLip(x,z)) return y<towerTop+.45
      if (bridgeSash(x,z,y,y)!==undefined) return true
    }
    if (b.code === '037') {
      if(westWall(x,z))return y<b.top+.45
      if(onLindePorch(x,z))return (x>=lindeFace || y>=porchTop-.19) && y<porchTop+.45
    }
    if (b.code === '006' && y>=b.base+3.8) return spaldingContact(b,x,z,y,y,0)!==undefined
    if (b.code === '091') return auditoriumSolid(x,z,y)
    // Downs' upper bays and glazed link stand over open ground.
    if (b.code === '047' && downsHit(b,x,z,y)) return true
    if (b.code === '079' && powellSolid(b,x,z,y)) return true
    // Noyes' crown and entrance slab reach past the mapped walls.
    if (b.code === '072' && noyesSolid(b.base,x,z,y)) return true
    // Under the eaves the footprint still decides.
    if (b.code === '290' && y>=fireSoffit) return fireContact(x,z,y,y,0)!==undefined
    // Retain the surveyed ground path under a projecting eave.
    if (b.northRoof && y >= b.northRoof.bottom) {
      const level = northHeight(b.northRoof,x,z,.001,y)
      if (level !== undefined) return y < level + .45
    }
    const [l, t, r, d] = b.bounds
    // Caltech Hall's upper floors and lobby canopy are wider than its
    // mapped ground outline.
    if (b.code === '032')
      return y < hallRoof(b,x,z) + 0.45 && (inside(b.p,x,z) || hallOverhang(x,z,y-b.base) ||
        hallCanopy(x,z,y-(b.poolBase ?? b.base)))
    if (b.utility) return y < plantRoof(x, z, y) + 0.45
    if (b.code === '099' && y >= apronBase) {
      const cap = averyCap(x,z)
      if (cap !== undefined) return y < cap + .45
    }
    if (b.code === '080' && portalHit(x,z,y,y,0)) return true
    if (b.code === '096' && (broadSolid(x, z, y - b.base) ||
        broadContact(x,z,y,y,0) !== undefined)) return true
    // The two raw roof polygons cover an open patio but miss part of the
    // enclosed counter. Use the recessed glass line below the raised shade.
    if (b.code === '096C' && y < (b.base ?? 0) + 4.32)
      return x > -146 && x < -130 && z > -234 && z < -222 && inside(broadFloor, x, z)
    if (b.truss && y>=b.truss.sections[0].bottom && y<shopHeight(b.truss,x,z,y)+.45)return true
    if (b.shop && y >= b.shop.floor && y < shopHeight(b.shop,x,z,y) + .45) return true
    if(b.catalina && y>=b.base+b.catalina.soffit)
      return y<roofAt(b,x,z)+.45 && inside(b.catalina.edge,x,z)
    if (b.mall) {
      if (inSlab(b,x,z,y)) return true
      // The projection on the service drive stops at the low west roof.
      if (y >= service + .45 && aboveServiceWing(b,x,z)) return false
    }
    // At Cahill the lower east wall runs straight below the notched roof.
    if (b.groundPlan === cahillBase && y < b.base + cahillBase.clearance)
      return floorSolid(b,x,z,y)
    if (b.code === '074' && inEave(b,x,z,y)) return true
    if ((b.code === '059'||b.code==='057') && z<111.13) {
      const g=galleryAt(b.code,x)
      if(g && galleryReturn(g,x,z) && y>=b.base+3.913 && y<b.base+8.395) return true
      const h=g&&galleryTop(g,z)
      if(z<105.66 && h!=null && y>=h-.302 && y<h+.45)return true
    }
    if (b.code === '059' && x > 260 && eastEave(x, z, y)) return true
    if (b.code === '059' && belowCloisterRoof(x,z)) {
      const top = b.base + cloisterHeight(z)
      if (y >= top - .205 && y < top + .45) return true
    }
    if (b.code === '019' && x>=-161.66 && x<=-159.94 && z>=-113.52 && z<=-79.885)
      return y < b.base+16.69
    // Browne's projecting porch spans the north indentation in the ground outline.
    if (b.code === '052' && abovePorch(x,z,y))
      return y < b.top + 0.45
    if (b.code === '051' && centerTower(x,z)) return y < b.base + centerRoof(x,z) + .45
    if (b.code === '014') {
      const east = eastHeight(x,z)
      if (east !== undefined) return y < b.base + east + .45
      if (eastContact(x,z,y,y,b.base,0) !== undefined) return true
      if (y >= b.base + 5.52) {
        const equipment = equipmentHeight(b.equipment,x,z)
        if (equipment !== undefined) return y < b.base + equipment + .45
      }
      if (inWestRecess(x,z)) return false
      // The raw survey is also queried without the installed blocks.
      if (b.equipment) for (const [left,right,front,back] of upperResidence)
        if (x>=left && x<=right && z>=front && z<=back) return y<b.base+11.14+.45
      // The west gallery cuts into the old ground footprint. The slab,
      // rail and return are separate, height-aware contacts.
      if (x>westPlan.left && x<=westPlan.right && z>=westPlan.front && z<westPlan.back)
        return y>=b.base+westPlan.soffit && y<b.base+7.47
      // Keep the stair-side wall on its drawn line so the turning
      // landing clears the walker envelope at the end of the flight.
      if (westResidence(x,z) && (x <= 35.62 || z >= -287.535))
        return y < b.base + 7.47
      if (x>=104.735 && x<=115.565 && z>=-324.625 && z<=-311.245)
        return x<=115.32+.245*Math.min(1,(-311.245-z)/4.015) && y < b.base+11.14
      if (x>=northLink[0] && x<=northLink[2] && z<=northLink[1] && z>=northLink[5])
        return y<b.base+11.13
    }
    return (
      x >= l &&
      x <= r &&
      z >= t &&
      z <= d &&
      ((b.lab && y < b.lab.low) || y < roofAt(b,x,z,b.code === '021' ? y : undefined) + 0.45) &&
      !(b.catalina && belowGallery(b.catalina,x,z,y-b.base)) &&
      !(b.code==='040' && x>loungeEast && y>=b.base+4.8) &&
      !(b.code==='024' && Math.abs(x+155.735)<4.1 && z>163.265 && y>b.base+8.5) &&
      !(b.code==='383' && carportOpen(x,z,y-b.base)) &&
      !(b.code==='072' && aboveNoyesWing(b,x,z,y)) &&
      b.code!=='027A' &&
      !(b.code==='036' && x<5.73 && z>174.88 && y>b.base+6.5) &&
      !(b.code==='080' && underPortal(x,z,y-b.base)) &&
      !(b.code==='093' && entryRecess(x,z,y)) &&
      !(b.code==='096' && broadOpen(x,z,y-b.base)) &&
      floorSolid(b,x,z,y) &&
      !(b.code==='018' && chenOpen(x,z,y-b.base)) &&
      !(b.code==='018' && x < -211.8 && z > -296 && y < b.base+4.36 &&
        Math.hypot(x+215.4,z+281.2)>.46) &&
      !(b.code === '061' && underReturn(x,z,y)) &&
      !(b.code === '061' && z>87.7 && z<103.29 &&
        ((x<328 && y<3.34) ||
         (x<332.9 && Math.abs(z-95.5)<1.3 && y<2.1))) &&
      !(b.code === '052' && x<=160.51 && z>-6.85 && z<-3.45 && y<b.base+3.14) &&
      !(b.code === '016' && x>=108.7 && x<113.9 && z> -219.57 && y<b.base+3.5) &&
      !(b.code === '016' && x>132.55 && x<136.05 && z>-217.9 && y<b.base+3.29) &&
      !(b.code === '016' && x < 108.7 && z >= -221.87 && z <= -219.57 && y > b.base + 2.5) &&
      !(b.code === '016' && stairBay(x,z) && y < b.base + 11.2) &&
      !belowLink(b, x, z, y) &&
      !underCalder(b, x, z, y) &&
      !galleryOpen(b, x, z, y) &&
      !southPassage(b, x, z, y) &&
      !(b.code==='074' && Math.abs(z+166.08)<13.34 &&
        y < b.base+5.48 && ((x> -155.51 && x< -106.5) ||
        (z+166.08-5.4*Math.round((z+166.08)/5.4))**2 + Math.max(0,y-b.base-3.04)**2 < 2.24**2)) &&
      // The public north/south passage goes under Resnick's upper floors.
      !(b.code === '019' && resnickOpen(x,z) && y < b.base + 4.05) &&
      // The mapped upper floors cover public outdoor space below the arches.
      !(
        b.code === '051' &&
        x > 133.59 &&
        (x < 144.7 || (z > 62.04 && z < 65.6)) &&
        z > 52.95 &&
        y < b.base + 3.5
      ) &&
      // Allow a low flight, but keep the same 12 cm overhead clearance
      // here as on a point camera probe in obstruction().
      !(b.code === '061' && underDrive(x,z,y-b.base,.12)) &&
      (inside(b.averyWalls ?? b.p, x, z) ||
        (b.code==='019' && y<b.base+4.05 && x>=-202 && x<=westGlass && z>=-83 && z<=southEntry)) &&
      !b.holes.some((h) => inside(h, x, z))
    )
  })
}
export function move(player, dx, dz, blocked, slide = true, maxStride = .38, intermediate) {
  const n = Math.ceil(Math.hypot(dx, dz) / maxStride)
  for (let i = 0; i < n; i++) {
    if (!slide) {
      // A bicycle can brake or reverse at an edge, but cannot sidestep.
      const x = player.x + dx / n,
        z = player.z + dz / n
      if (blocked(x, z)) break
      player.x = x
      player.z = z
      continue
    }
    const startX = player.x
    if (!blocked(startX + dx / n, player.z)) player.x += dx / n
    const nextZ = player.z + dz / n
    if (!blocked(player.x, nextZ)) {
      // Both legs fit, but their chord might cut a corner. If the other
      // order would clip it, preserve the actual bend for the room.
      if (intermediate && startX !== player.x && nextZ !== player.z && blocked(startX, nextZ))
        intermediate(player)
      player.z = nextZ
    }
    if (intermediate && i+1<n) intermediate(player)
  }
}

// Keep footprint order for overlapping buildings and underpasses.
export function buildingIndex(buildings) {
  const hasNorthField = buildings.some(b=>b.code==='001')
  const hasWatson = buildings.some(b=>b.code==='095')
  const cells = new Map(),
    cell = (v) => Math.floor(v / 32)
  for (const building of buildings) {
    const [l, t, r, d] = building.code==='091' ? drumLimits : building.code==='290' ? fireLimits : building.northRoof?.limits ?? building.catalina?.limits ?? building.utility?.limits ?? building.shop?.limits ?? building.truss?.limits ?? building.bounds
    // Index projections even when a façade falls just inside a cell edge.
    const margin = building.code==='093' ? 5.3 : building.code==='006' ? 2 : building.lab ? .16 : building.code==='021' ? 1.9 :
      building.code==='047' ? 11 : building.code==='072' ? 2 : building.code==='078' ? 1.1 : building.code==='081' ? 3.5 : building.code==='022' ? 1.1 :
      building.code==='290' ? .12 : 0
    for (let i = cell(l-margin); i <= cell(r+margin); i++)
      for (let j = cell(t-margin); j <= cell(d+margin); j++) {
        const key = i * 1024 + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(building)
      }
  }
  const lookup = (x, z, y) => {
    const near = cells.get(cell(x) * 1024 + cell(z))
    if (near) return occupied(near, x, z, y)
  }
  // A thin cornice can fit between the point probes above and below the
  // eye. Test the entire vertical interval against the projecting sections.
  lookup.roofContact = (x,z,bottom,top,floor) => {
    // Restoring a link supplies the floor so a lintel, glass or a pier
    // counts even below the slab. Ordinary movement tests these separately.
    if (hasNorthField && z>=401.7 && z<=410.1) {
      const roof=pavilionContact(x,z,Math.max(bottom,top-1.37),top)
      if(roof!==undefined) return roof
    }
    if (hasWatson && bottom<watsonRoof.top && (
      (top>watsonRoof.soffit && coversLobby(x,z,.22)) ||
      (floor!==undefined && lobbyObstacle(x,z,bottom,top,.22,floor))
    )) return watsonRoof.top
    const near = cells.get(cell(x)*1024+cell(z))
    if (!near) return
    for (const o of near) {
      // A saved flight can have only the upper point inside the soffit.
      // Match both the altitude above the paving and the absolute opening.
      if(o.code==='061' && floor!==undefined && top-1.37<o.top+.45 &&
          z>87.69 && z<103.3 && x>=308.29 && x<329.21 &&
          ((top-.12-floor>3.95 && top-1.37-floor<5.45 && gardenCeiling(x,z,.22)) ||
           (top-.12>=3.34 && x<328 && occupied([o],x,z,top-.12)))) return o.top
      if(o.code==='014'){
        const cap=eastContact(x,z,Math.max(bottom,top-1.37),top,o.base)
        if(cap!==undefined)return cap
      }
      if(o.code==='047'){
        const cap=downsContact(o,x,z,Math.max(bottom,top-1.37),top)
        if(cap!==undefined)return cap
      }
      if(o.code==='072'){
        const cap=noyesContact(o.base,x,z,Math.max(bottom,top-1.37),top)
        if(cap!==undefined)return cap
      }
      if(o.code==='074'){
        const cap=wellContact(x,z,Math.max(bottom,top-1.37),top,o.base+o.h+1.06)
        if(cap!==undefined)return cap
      }
      if(o.code==='079'){
        const cap=powellProjection(o,x,z,Math.max(bottom,top-1.37),top)
        if(cap!==undefined)return cap
      }
      if(o.code==='080' && portalHit(x,z,Math.max(bottom,top-1.37),top))return portalRoof
      if(o.code==='096'){
        const h=broadContact(x,z,Math.max(bottom,top-1.37),top)
        if(h!==undefined)return h
      }
      if(o.code==='054'){
        const h=northLedge(x,z,bottom,top)
        if(h!==undefined)return h
      }
      if(o.code==='060'){
        const h=blackerLip(x,z,bottom,top)
        if(h!==undefined)return h
      }
      if(o.code==='086'){
        const h=servicesContact(x,z,bottom,top)
        if(h!==undefined)return h
      }
      if(o.code==='290'){
        const h=fireContact(x,z,bottom,top)
        if(h!==undefined)return h
      }
      if(o.code==='025'){
        const h=armsTrim(x,z,bottom,top)
        if(h!==undefined)return h
      }
      if(z>143 && z<149.4 && (o.code==='033E'||o.code==='037')){
        const cap=portalCap(o.code,x,z,bottom,top)
        if(cap!==undefined)return cap
      }
      if(o.code==='006'){
        // A saved flight can safely skim a sill below its one-metre probe.
        const cap=spaldingContact(o,x,z,Math.max(bottom,top-1.37),top)
        if(cap!==undefined)return cap
      }
      if(o.code==='049') {
        const height=serviceProjection(o,x,z,bottom,top)
        if(height!==undefined)return height
      }
      if(o.code==='093') {
        const height=mooreOverhang(x,z,bottom,top)
        if(height!==undefined)return height
      }
      if(o.code==='020') {
        const shade=schlingerAwning(o,x,z,bottom,top)
        if(shade!==undefined)return shade
      }
      if(o.code==='021'){
        const cap=muddContact(x,z,bottom,top)
        if(cap!==undefined)return cap
      }
      if(o.code==='021' || o.code==='022' || o.code==='078' || o.code==='081') {
        // Keck's fascia and upper ribs sit over the path. Keep a flight
        // already clear of their tops. Undo the head margin before
        // subtracting one metre to keep exact contact clear of the ribs.
        const low=o.code==='078' && floor!==undefined ? Math.max(bottom,top-.37-1) : bottom
        const cap=labOverhang(o,x,z,low,top)
        if(cap!==undefined)return cap
      }
      if (o.lab) {
        const rim = labCoping(o.lab,x,z,bottom,top)
        if (rim!==undefined) return rim
      }
      const plan = o.northRoof
      if (!plan || plan.bottom === undefined || top < plan.bottom || bottom > plan.peak+.45) continue
      // The same .12 m horizontal margin applies on descent as in flight.
      const level = northHeight(plan,x,z,.12,top)
      if (level !== undefined && bottom < level+.45) return level
    }
  }
  // Query from above. A pedestrian can walk under an upper storey and
  // through an arcade, but both of those roofs still shelter the path.
  lookup.shelter = (x, z, ground) => {
    const near = cells.get(cell(x) * 1024 + cell(z))
    let height = hasWatson && coversLobby(x,z) ? Math.max(ground,watsonRoof.top) : ground
    if (near) for (const b of near) {
      if (b.code === '096') height=Math.max(height,hoodHeight(x,z) ?? ground)
      // Lloyd's ledge covers the walk beside the footprint.
      if (b.code === '054') height=Math.max(height,northLedge(x,z,-Infinity,Infinity,0) ?? ground)
      if (b.code === '060') height=Math.max(height,blackerLip(x,z,-Infinity,Infinity,0) ?? ground)
      if (b.code === '086') height=Math.max(height,servicesContact(x,z,-Infinity,Infinity,0) ?? ground)
      if (b.code === '072') {
        const canopy = canopyHeight(x, z)
        if (canopy) height = Math.max(height, b.base + canopy)
      }
      const y = roofAt(b, x, z)
      if (y > height && Number.isFinite(y) && occupied([b], x, z, y - .08)) height = y
    }
    return height
  }
  // Reuse the movement index for the few labels that survive screen clipping.
  lookup.between = (a, b) => {
    const buildings = new Set()
    for (let i = cell(Math.min(a.x, b.x)); i <= cell(Math.max(a.x, b.x)); i++)
      for (let j = cell(Math.min(a.z, b.z)); j <= cell(Math.max(a.z, b.z)); j++) {
        const near = cells.get(i * 1024 + j)
        if (near) for (const o of near) buildings.add(o)
      }
    return buildings
  }
  return lookup
}

// Split the sightline at actual footprint edges. Stepping along it in 3 m
// increments skips narrow walls and clips corners differently on each frame.
function cuts(ring, eye, dx, dz, start, end, times) {
  let [x, z] = ring.at(-1)
  for (const [X, Z] of ring) {
    const u = X - x, v = Z - z
    const det = dx * v - dz * u
    if (det) {
      const s = ((x - eye.x) * dz - (z - eye.z) * dx) / det
      const t = ((x - eye.x) * v - (z - eye.z) * u) / det
      if (s >= 0 && s <= 1 && t > start && t < end) times.push(t)
    }
    x = X
    z = Z
  }
}

export function obscured(lookup, camera, target) {
  const dx = target.x - camera.x,
    dz = target.z - camera.z
  const distance = Math.hypot(dx, dz)
  if (distance < 8) return false
  const owner = lookup(target.x, target.z)
  const dy = target.y - camera.y
  const start = 0.2 / distance, end = 1 - 0.2 / distance
  if (!lookup.between) {
    // A point-only lookup has no footprint edges to intersect.
    for (let t = start; t < end; t += 0.25 / distance) {
      const hit = lookup(camera.x + t * dx, camera.z + t * dz, camera.y + t * dy)
      if (hit && hit !== owner) return true
    }
    return false
  }
  for (const o of lookup.between(camera, target)) {
    if (o === owner) continue
    if (o.code === '099' && crossesAvery(camera,dx,dy,dz,start,end)) return true
    if (Math.min(camera.y, target.y) >= o.top + 0.45) continue
    if (o.utility) {
      if (crossesPlant(camera, dx, dy, dz, start, end)) return true
      continue
    }
    if (o.code==='021' && crossesSections(muddSections,camera,dx,dy,dz,start,end)) return true
    // Thin screens and a pointed roof. Test the drawn parts themselves.
    if (o.code === '086') {
      if (crossesServices(camera,dx,dy,dz,start,end)) return true
      continue
    }
    // Lloyd's ledge hangs past its footprint.
    if (o.code === '054' && crossesLedge(camera,dx,dy,dz,start,end)) return true
    // The eaves overhang the footprint, so test the drawn roof first.
    if (o.code === '290' && crossesFire(camera,dx,dy,dz,start,end)) return true
    const section=o.shop ?? o.truss
    if (section && crossesShop(section,camera,dx,dy,dz,start,end)) return true
    if (o.mall && crossesHall(o,camera,dx,dy,dz,start,end)) return true
    if (o.code==='079' && crossesSlab(camera,dx,dy,dz,start,end)) return true
    const [l, top, r, bottom] = o.code==='047' ? downsLimits : o.code==='072' ? noyesLimits :
      o.code==='079' ? powellLimits(o) : o.northRoof?.limits ?? o.catalina?.limits ?? o.bounds
    if (l > Math.max(camera.x, target.x) || r < Math.min(camera.x, target.x) ||
        top > Math.max(camera.z, target.z) || bottom < Math.min(camera.z, target.z)) continue
    const times = [start, end]
    cuts(o.averyWalls ?? o.p, camera, dx, dz, start, end, times)
    if (o.code === '047') for (const ring of downsSections(o)) cuts(ring,camera,dx,dz,start,end,times)
    if (o.code === '072') for (const ring of noyesSections) cuts(ring,camera,dx,dz,start,end,times)
    if (o.code === '079') for (const ring of powellSections) cuts(ring,camera,dx,dz,start,end,times)
    if (o.northRoof)
      for (const ring of o.northRoof.rings) cuts(ring,camera,dx,dz,start,end,times)
    if (o.lab) {
      for (const {ring} of o.lab.fields) cuts(ring,camera,dx,dz,start,end,times)
      for (const {ring} of o.lab.plant) cuts(ring,camera,dx,dz,start,end,times)
    }
    if (o.code === '043') libraryCuts(camera,dx,dz,start,end,times)
    if (o.fitzhugh) cuts(o.fitzhugh.west.p,camera,dx,dz,start,end,times)
    if (o.code === '040')
      for (const [l,t,r,d] of [...plant, [inset.west,inset.north,loungeWest,inset.south]])
        cuts([[l,t],[l,d],[r,d],[r,t]],camera,dx,dz,start,end,times)
    // Blacker's lips hang outside its footprint.
    if (o.code === '060' && crossesLip(camera,dx,dy,dz,start,end)) return true
    if (hasNorthEnd(o.code) || o.code === '060') {
      // The roof is sloped, so split the view at each change of pitch.
      for (const ring of houseRoofLines(o)) cuts(ring,camera,dx,dz,start,end,times)
    }
    if (hasNorthEnd(o.code)) {
      const [L,T,R,D] = capRect(o.code)
      cuts([[L,T],[L,D],[R,D],[R,T]],camera,dx,dz,start,end,times)
    }
    if (o.catalina){
      cuts(o.catalina.edge,camera,dx,dz,start,end,times)
      cuts(o.catalina.ridge,camera,dx,dz,start,end,times)
      if (o.catalina.stack) cuts(o.catalina.stack.ring,camera,dx,dz,start,end,times)
    }
    if (o.code === '074') for (const ring of wellSections) cuts(ring,camera,dx,dz,start,end,times)
    for (const ring of o.holes) cuts(ring, camera, dx, dz, start, end, times)
    if (dy) {
      const roof = (o.top + 0.45 - camera.y) / dy
      if (roof > start && roof < end) times.push(roof)
      const levels = o.code === '047' ? downsHeights(o) : o.code === '072' ? noyesHeights(o.base) : []
      for (const level of levels) {
        const t = (level - camera.y) / dy
        if (t > start && t < end) times.push(t)
      }
    }
    times.sort((a, b) => a - b)
    // Keep occupied's modeled openings and low wings, including passages
    // that do not have their own rings in the GIS outlines.
    // The station's roof was tested exactly above. Only its walls remain.
    // Inside the Institute's roof wells a view meets the drawn height.
    const solid = (t) => {
      const x = camera.x + t * dx, z = camera.z + t * dz, y = camera.y + t * dy
      if (o.code === '290' && y >= fireSoffit) return false
      const deck = o.code === '074' ? wellHeight(x, z) : undefined
      return deck === undefined ? occupied([o], x, z, y) : y < deck
    }
    for (let i = 1; i < times.length; i++) {
      const a = times[i - 1], b = times[i]
      if (b - a < 1e-7) continue
      const mid = (a + b) / 2
      // Surveyed roof sets, Downs and Noyes reach past the mapped ring.
      if (!o.northRoof && o.code !== '047' && o.code !== '072' &&
          !inside(o.catalina?.edge ?? o.averyWalls ?? o.p, camera.x + mid * dx, camera.z + mid * dz)) continue
      const inset = Math.min((b - a) / 4, 0.01 / distance)
      if (solid(mid) || solid(a + inset) || solid(b - inset)) return true
    }
  }
  return false
}
