import { biologyGrade } from '../beckman/biologyEast'
import { barnGrade, barnPatch } from '../athletics/barnPlan'
import { driveCut } from '../athletics/parkingDrive'
import { fieldStairPatch } from '../athletics/fieldStairPlan'
import { mooreGrade } from '../moore/mooreApproach'
import { schlingerGrade } from '../chemistry/schlingerWalk'
import { poolView } from '../../engine/poolView'
import { profiles } from '../../engine/quality'
import { terrainBuffers } from '../../engine/terrainGrid'
import { flowTime } from './flow'
import { cahillEntry, lightWell } from '../cahill/cahillPlan'
import { lindeSupport } from '../linde/lindeLanding'
import { courtSupport } from '../hameetman/diningStair'
import { studySupport } from '../bechtel/mooreStudySteps'
import { armsSupport } from '../arms/armsSteps'
import { bridgeRoad } from '../bridge/bridgeLane'
import { averyCourt, averyLanding, averyGrade } from '../avery/averyCourt'
import { drivewayGrade } from '../avery/averyDrive'
import { wilsonGrade } from '../wilson/wilsonDrive'
import { hallGrade } from '../hall/hallSteps'
import { auditoriumApron, auditoriumGrade } from '../beckman/beckman'
import { libraryGrade, libraryPaths } from '../fairchild/libraryWalk'
import { eastGrade } from '../athenaeum/eastCourts'
import { houseGrade } from '../houses/houseCourts'
import { westPatch, entryPatch } from '../jorgensen/jorgensenRamp'
import { labGrade } from '../jorgensen/jorgensenEntry'
import { entryGrade, pondGrid } from './lilyEntry'
import { fieldGrade } from '../athletics/p3'
import { pondBridges } from '../throop/pondBridges'
import { copingRuns, drawBridgeAprons, drawBridgeSpan, poolGrade } from './poolSteps'
import { waterForms } from './waterForms'
import { lawnGrade } from './westLawn'
import { dabneyGrade } from '../dabney/dabneySteps'
import { plazaGrade, lilyGrade, lilyPonds } from './plazas'
import { waterLilies, lilyShader } from './waterLilies'
import { waterMotion } from '../../gameplay/slosh'
import { mallGrade, northGrade } from '../hall/mall'
import { deckGrade } from '../athletics/aquatics'
import { pondRing, pondGeometry, pondLevel, pondMirror, rockGarden, bank } from '../throop/garden'
import { terraceSupport } from '../athenaeum/terraceFlight'
import { tennisApproach } from '../athletics/tennisGrade'
import { courtGround } from '../athletics/tennis'
import { glanvilleGrade } from '../beckman/glanvillePlan'
import { genePool, poolMosaic } from './genePool'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { sample } from '../../gameplay/geo'
import { reflector } from '../../engine/reflections'
const datum = 231.98
const level = 233.31 - datum
export function bridgeDeck(z) {
  const t = (z - 92.25) / 8.25
  return level + 0.045 + 0.57 * Math.max(0, 1 - t * t)
}
// Local low points on paved routes, in campus metres. Estimate the floor
// from the lower of the two shoulders about four metres from each dip.
// Leave the designed ramps, stairwells and light wells out of this list.
const pavingFloors = [
  [32, -566, 7.76], [445, -510, 4.32], [445, -482, 4.04], [459, -482, 3.81],
  [-263, -439, 6.4], [-222, -308, 4.28], [-386, -307, 5.09],
  [-116, -228, 5.16], [20, -215, 3.29], [14, -211, 3.32], [21, -202, 3.08],
  [187, -166, 1.58], [-212, -124, 3.59], [-203, -124, 3.59],
  [-222, -123, 2.97], [-221, -90, 3.56], [264, -81, -0.11],
  [109, -32, -0.05], [-84, -30, 2.11],
  [36, -23, -0.14], [48, -22, -0.28],
  [361, 45, -3.77], [335, 54, -3.45], [-426, 137, -1.23],
  [106, 152, -3.56], [112, 156, -3.74], [-170, 156, -2.16], [-98, 168, -1.31],
  [-426, 179, -1.16], [283, 188, -3.48],
  [-295, 349, -2.85],
  // Shallow bowls in continuous service pavement and the Bechtel Mall path.
  [-110, 192, -1.54], [-141, 192, -1.4], [-254, -180, 2.25], [-230, 91, .29],
]

// The survey visits every grid point. Only a few rows intersect a repair.
// Keep the original order wherever the eight-metre shoulders overlap.
const pavingRows = new Map()
for (const repair of pavingFloors) {
  const row = Math.floor(repair[1] / 8)
  for (let i = row - 1; i <= row + 1; i++) {
    if (!pavingRows.has(i)) pavingRows.set(i, [])
    pavingRows.get(i).push(repair)
  }
}
function easePaving(x, z, h) {
  const row = pavingRows.get(Math.floor(z / 8))
  if (!row) return h
  for (const [cx, cz, floor] of row) {
    if (h >= floor || Math.abs(z-cz) >= 8 || Math.abs(x-cx) >= 8) continue
    const distance = Math.hypot(x-cx,z-cz)
    h += (floor-h) * (1-T.MathUtils.smoothstep(distance,2,8))
  }
  return h
}

// Follow the mapped cycleway between Steele, substation 274 and Jorgensen.
// Survey shoulders near x=106 and 130 are about +0.94 and -0.03 m. The
// intervening paving grade is estimated. Blend beyond the lane to allow
// for interpolation across the 3 m terrain triangles at this location.
function steeleAlley(x, z, h) {
  const axis = x <= 109.3 ? -75.77 : x <= 119.1
    ? -75.77 - (x - 109.3) * 4.15 / 9.8
    : -79.92 + (x - 119.1) * .28 / 39.4
  const { smoothstep, lerp } = T.MathUtils
  const weight = smoothstep(x, 102, 109.3) * (1 - smoothstep(x, 127, 133))
    * (1 - smoothstep(Math.abs(z - axis), 3, 6))
  return lerp(h, .94 - .97 * smoothstep(x, 106, 130), weight)
}

export function terrainSampler({ relief, near }, data) {
  const pond = pondRing(data)
  const originHeight = near && sample(near, 0, 0)
  const blend = T.MathUtils.lerp
  // One metre survey, before any fitted grade.
  function lidar(x, z) {
    const a = x + 500,
      b = z + 600,
      u = a % 1,
      v = b % 1,
      i = Math.floor(b) * 1001 + Math.floor(a)
    return 230 - datum + 0.01 * blend(
      blend(relief[i], relief[i + 1], u),
      blend(relief[i + 1001], relief[i + 1002], u),
      v,
    )
  }
  return function ground(x, z, deck = true) {
    // Blend the one metre survey into the regional terrain at the perimeter.
    const weight = T.MathUtils.smoothstep(
      Math.min(500 - Math.abs(x), 600 - Math.abs(z)),
      0,
      48,
    )
    let h = 0
    if (weight < 1) h = sample(near, x, z) - originHeight
    if (weight > 0) h = blend(h, lidar(x, z), weight)
    h = easePaving(x, z, h)
    if (x > -26 && x < -1.85 && z > 458 && z < 473.3) h = barnGrade(x,z,h)
    if (x >= -296 && x <= -257 && z >= 336 && z <= 357) h = wilsonGrade(x, z, h)
    // C45 and LA-B23. The kerb rises into raised beds at both sides of
    // Keck. Follow the eastward fall of the paving between their faces.
    if (x > 57 && x < 69 && z > -78 && z < -64) {
      const floor = .60 - .031 * (x-58)
      // Follow the existing grade to the recessed door at Z -71.31.
      const jamb = T.MathUtils.smoothstep(Math.abs(z+71.31),.85,3)
      const edge = Math.min(x-57.9 + .9*jamb, (69-x)/2, z+78, -64-z)
      h = blend(h, floor, T.MathUtils.smoothstep(edge,0,1))
    }
    if (x > 102 && x < 133 && z > -86 && z < -69) h = steeleAlley(x, z, h)
    // Del Mar east of Chester. Fit the surveyed crown along the diagonal
    // and retain a gentle cross slope through the two sidewalks.
    if (x > 87 && x < 224 && z < -345) {
      const across = z+380+(x-121)*.36
      const edge = Math.min(x-87,224-x,19-Math.abs(across))
      const grade = 5.12-.000135*(x-153)**2-.012*across
      h = blend(h,grade,T.MathUtils.smoothstep(edge,0,5))
    }
    if(x>181 && x<219 && z> -356 && z< -331) h=drivewayGrade(x,z,h)
    // Interpolate the paving beside the southeast shade from the surrounding grade.
    if (x > -156 && x < -143 && z > -21 && z < -7) {
      const edge = Math.min(x + 156, -143 - x, z + 21, -7 - z)
      const grade = 2.73 + .022 * (x + 150) - .025 * (z + 13)
      h = blend(h, grade, T.MathUtils.smoothstep(edge, 0, 3))
    }
    // Blend out the sharp survey hollow at Schlinger's southeast corner.
    if(x>-88 && x<-71 && z>-44 && z<-27){
      const edge=Math.min(x+88,-71-x,z+44,-27-z)
      h=blend(h,1.61-.045*(x+77)-.04*(z+33),T.MathUtils.smoothstep(edge,0,4))
    }
    // The classified ground ends inside the South Houses garden. Low
    // first returns under the trees stay level with the arcade to z=132.
    if (x>199 && x<235 && z>123 && z<138) {
      const edge=Math.min(x-199,235-x,z-123,138-z)
      h=blend(h,-1.455,T.MathUtils.smoothstep(edge,0,3))
    }
    // Ease the south walk into the five Gates rises. The smoothed
    // ground alone left a 27–34 cm curb under the lowest tread.
    if(x>52 && x<62 && z>76 && z<82){
      const edge=Math.min(x-52,62-x,z-76,82-z)
      h=blend(h,-1.339,T.MathUtils.smoothstep(edge,0,2.1))
    }
    // Keep the paving below the sloping Dabney ramp, including its toe.
    if(x>25 && x<32 && z>45 && z<59){
      const edge=Math.min(x-25,32-x,z-45,59-z)
      h=blend(h,-1,T.MathUtils.smoothstep(edge,0,1.9))
    }
    // Follow the steady rise to the south steps at Noyes.
    if (x > -154 && x < -128 && z > -48 && z < -13) {
      const edge = Math.min(x+154,-128-x,z+48,(-17-z)*2.5 + Math.max(0,x+146))
      h = blend(h, 3.17 - .048*(z+21) - .009*(x+142), T.MathUtils.smoothstep(edge,0,5))
    }
    // Keep San Pasqual Walk close to the Crellin door sills. Blend out
    // beyond the portals rather than following the raised survey returns.
    if(x>-125 && x<-105 && z>7 && z<41)
      h=blend(h,.46,T.MathUtils.smoothstep(Math.min((x+125)/7,(-105-x)/3,(z-7)/11,(41-z)/12),0,1))
    // Remove the old causeway from the survey and level the new landing.
    if(x>-179 && x<-154 && z>-330 && z<-305) {
      const t=T.MathUtils.smoothstep(-z,313,320)
      const bed=.15+4.54*t
      h=blend(h,bed,T.MathUtils.smoothstep(Math.min(x+179,-154-x,-305-z,z+330),0,6))
    }
    if(x>-167 && x<-126 && z>-248 && z<-219)
      h=blend(h,5.08,T.MathUtils.smoothstep(Math.min(x+167,-126-x,z+248,-219-z),0,3))
    // Ease up to the level Institute pool from the auditorium. Extend
    // the side transitions at this end too, keeping the west arcade intact.
    if (x > -103.45 && x < -50.45 && Math.abs(z+166.3) < 13.9) {
      const sideRun = 3 + 4*T.MathUtils.smoothstep(x,-73,-61)
      const edge = Math.max((-100.45-x)/3, (x+60.45)/10, (Math.abs(z+166.3)-6.9)/sideRun)
      h = blend(3.84,h,T.MathUtils.smoothstep(edge,0,1))
    }
    // Resolve the waterline independently of lidar returns from fountains and deck.
    if (x >= -66 && x <= -11 && z >= 83 && z <= 101) {
      if (deck && Math.abs(x + 32.5) < 1.63 && z >= 84 && z <= 100.5)
        return bridgeDeck(z)
      return poolGrade(x, z, level - 0.045)
    }
    if (x > -37 && x < -7 && z > -134 && z < -130) {
      // Smooth the approach for wheels and the player's eye, with stepped tread geometry.
      const s = Math.min(1, (-130 - z) / 3.3)
      h = blend(
        h,
        234.64 - datum + s * 0.83,
        1 - T.MathUtils.smoothstep(Math.abs(x + 22), 6, 14),
      )
    }
    h=auditoriumGrade(x,z,h)
    // Keep the pavilion terrace level. Blend the surveyed slope back in
    // beyond the building so neither the chairs nor the slab float.
    if (x > 15 && x < 120 && z > -329 && z < -270)
      h = blend(
        h,
        4.01,
        T.MathUtils.smoothstep(
          Math.min(x - 15, 120 - x, z + 329, -270 - z),
          0,
          7,
        ),
      )
    // Gentle rise from the north brick edge of Moore Walk to the entry.
    if (x > 49 && x < 67 && z > -281 && z < -265) {
      const edge = Math.min(x - 49, 67 - x, -265 - z, z + 281)
      const ramp = 3.49 + .52 * T.MathUtils.clamp((-266.54 - z) / 11.96, 0, 1)
      h = blend(h, ramp, T.MathUtils.smoothstep(edge, 0, 1.5))
    }
    // Level the south forecourt from the Lura stairs to the east approach.
    if (x > -191 && x < -127 && z > -283 && z < -259) {
      const edge = Math.min(x + 191, -127 - x, z + 283, -259 - z)
      h = blend(h, 4.85, T.MathUtils.smoothstep(edge, 0, 4))
    }
    // A shared apron keeps the first riser uniform across Chen's wide flight.
    if(x>-227 && x<-216 && z>-299 && z<-272)
      h=blend(h,4,T.MathUtils.smoothstep(Math.min(x+227,-216-x,z+299,-272-z),0,4))
    // Level the Wilson drop-off below the entrance steps and planter lip.
    if(x>-238 && x<-216 && z>-120 && z<-104){
      const apron=2.28+1.36*T.MathUtils.smoothstep(x,-222,-217)
      h=blend(h,apron,T.MathUtils.smoothstep(Math.min(x+238,-216-x,z+120,-104-z),0,4))
    }
    // Carry the Resnick south door level across the survey trench and
    // ease down to Wilson and the Braun frontage beyond the fork.
    if (x > -235 && x < -202 && z > -94 && z < -67) {
      const edge = Math.min(x+235,-202-x,z+94,-67-z)
      h = blend(h, 3.65, T.MathUtils.smoothstep(edge,0,8))
    }
    // Steele House. The survey mixed the porch into its approach. Blend
    // the outer red riser down to the path, retaining the entry datum.
    if(x>195 && x<203 && z>-231 && z<-219) {
      const margin=Math.min(x-195,203-x,5.3-Math.abs(z+225.17))
      h=blend(h,2.683-.038*(x-198),T.MathUtils.smoothstep(margin,0,2))
    }
    // Lab entry aprons and ramp landings, with local blends into the survey.
    if (x > 108 && x < 152 && z > -57 && z < -15) {
      const w = T.MathUtils.smoothstep(
        Math.min(x - 108, 152 - x, z + 57, -15 - z),
        0,
        8,
      )
      h = blend(h, -0.47 * T.MathUtils.smoothstep(z, -31.8, -28.6), w)
    }
    if (x > -222 && x < -155 && z > -125 && z < -72)
      h = blend(
        h,
        3.65,
        T.MathUtils.smoothstep(
          Math.min(x + 222, -155 - x, z + 125, -72 - z),
          0,
          6,
        ),
      )
    if (x > -3 && x < 32 && z > 119 && z < 151)
      h = blend(
        h,
        -0.62,
        T.MathUtils.smoothstep(Math.min(x + 3, 32 - x, z - 119, 151 - z), 0, 6),
      )
    if(x>27 && x<42 && Math.abs(z-39.27)<9)
      h=blend(h,-.93,T.MathUtils.smoothstep(Math.min(x-27,42-x,9-Math.abs(z-39.27)),0,3))
    if (x > 68 && x < 107 && z > -184 && z < -141)
      h = blend(h,.98,T.MathUtils.smoothstep(Math.min(x-68,107-x,z+184,-141-z),0,5))
    // Red Door's north sidewalk meets the level entrance. Let the rise
    // toward the planted bed begin outside the usable width.
    if (x>122 && x<140 && z>17 && z<25) {
      const w = Math.min((x-122)/4, (140-x)/4, (z-17)/3, (25-z)/3)
      h = blend(h, -1.404, T.MathUtils.smoothstep(w,0,1))
    }
    h=libraryGrade(x,z,h,lidar)
    if (x>50 && x<100 && z>17 && z<56) h=libraryPaths(x,z,h)
    // The library tread supplies the finished paving and walking surface.
    // Recess the terrain vertices under it so the lawn cannot fight the slab.
    if (!deck && x >= 52 && z >= 25 && z <= 54) {
      // The extra 57.9 m retaining-wall column sits just 10 cm from the
      // next grid line. Carry the recess past it at the two open ends.
      if (x <= 57.9) h -= .025
      else if (x < 59 && (z <= 27 || z >= 52)) h -= .025*(59-x)
    }
    if (z > 408 && z < 455 && x > -179 && x < -108) return deckGrade(x, z, h)
    // The two planter edges bound the Spalding plaza stair.
    if (x > -151 && x < -131 && z > 223 && z < 240) {
      const w = T.MathUtils.smoothstep(Math.min(x+151,-131-x,z-223,240-z),0,5)
      h = blend(h, -.57 - .6*T.MathUtils.clamp((x+142.6)/2,0,1),w)
    }
    // The two leaves and fixed panel on Morrisroe's Wilson side share
    // a sill. Flatten only the two terrain triangles nearest that threshold.
    if (x > -236 && x < -227 && z > 465 && z < 477) {
      const margin = Math.min(x+236,-227-x,z-465,477-z)
      h = blend(h, -5.11, T.MathUtils.smoothstep(margin,0,3))
    }
    // South Mudd. Lower the approach, keeping the top tread at the colonnade.
    if (x>-236 && x<-217 && z>174 && z<186) {
      const {clamp, smoothstep} = T.MathUtils
      const apron = -.83 + .75*clamp((x+230)/2,0,1)
      const weight = smoothstep(Math.min(x+236,-217-x),0,2.8) *
        smoothstep(z,174,179) * smoothstep(186-z,0,2.05)
      h=blend(h,apron,weight)
    }
    h = fieldGrade(x,z,h)
    if (x > -158 && x < -104 && z > -183 && z < -150) h = glanvilleGrade(x, z, h)
    h = lawnGrade(x, z, h)
    h = plazaGrade(x, z, h)
    h = z < 26 ? northGrade(x, z, h) : mallGrade(x, z, h)
    h = lilyGrade(x, z, h)
    h = labGrade(x,z,h)
    if (x > -46 && x < -39 && z > -64 && z < -52) h = biologyGrade(x,z,h)
    // Linde north court, LA-B23 low returns. Keep the lower four steps
    // above the apron and the crossing level under the separate ramp.
    if (x > -161 && x < -143 && z > 117 && z < 130) {
      const edge = Math.min(x + 161, -146 - x, z - 117, (130 - z) * 1.4)
      const court = .37 + .06 * Math.min(3, Math.abs(x + 155))
      const lane = T.MathUtils.smoothstep(z, 123, 123.7)
      const fit = T.MathUtils.smoothstep(edge, 0, 3) *
        Math.max(lane, 1 - T.MathUtils.smoothstep(x, -152, -149))
      h = blend(h, blend(court, .91, lane), fit)
      // Under the last metre of the rear fill the survey picks up the
      // return against the wall. Keep that corner below the ramp surface.
      const corner = Math.min(1 - Math.abs(x+146)/3, 1 - Math.abs(z-127.7)/1.25)
      h -= .134 * T.MathUtils.smoothstep(corner,0,1)
    }
    if (x>1 && x<106 && z> -232 && z< -184) h = mooreGrade(x,z,h)
    // Annenberg's approach stays at sidewalk height up to the doorway flight.
    if(x>127 && x<142 && z>-221 && z<-203){
      const edge=Math.min(x-127,142-x,z+221,-203-z)
      h=blend(h,2.2+.74*T.MathUtils.clamp((-214.8-z)/1.8,0,1),T.MathUtils.smoothstep(edge,0,4))
    }
    if(x>58&&x<74&&z> -124&&z< -109)
      h=blend(h,.605,T.MathUtils.smoothstep(Math.min(x-58,74-x,z+124,-109-z),0,2.5))
    h = eastGrade(x,z,h)
    h = houseGrade(x,z,h)
    // B23 places the Bridge stairs on a level landing at each end. The
    // raised wall return used to cut diagonally through three west treads.
    if (x> -47.7 && x< -40.5 && z>144 && z<153) {
      const edge=Math.min(x+47.7,-40.5-x,z-144,153-z)
      const grade=.052-.778*T.MathUtils.clamp((z-147)/3,0,1)
      h=blend(h,grade,T.MathUtils.smoothstep(edge,0,1.48))
    }
    // Caltech Hall west approach. Match the landings and keep the treads
    // level across the four-metre opening between the shrub borders.
    if(x>-104 && x<-92 && z>96 && z<106) {
      const w=T.MathUtils.smoothstep(Math.min(x+104,-92-x,z-96,106-z),0,3)
      h=blend(h,.9+1.14*T.MathUtils.clamp((x+101)/6,0,1),w)
    }
    h = dabneyGrade(x,z,h)
    // Remove isolated survey peaks on Schlinger Walk and below the
    // raised Beckman Institute loading platform.
    if(x>-115 && x<-73 && z>-39 && z<-8){
      const edge=Math.min(x+115,-73-x,z+39,-8-z)
      h=blend(h,1.56-.017*(x+83),T.MathUtils.smoothstep(edge,0,5))
      h=schlingerGrade(x,z,h)
    }
    if(x>-154 && x<-130 && z>-135 && z<-122){
      const edge=Math.min(x+154,-130-x,z+135,-122-z)
      h=blend(h,3.97,T.MathUtils.smoothstep(edge,0,3))
    }
    // California Boulevard opposite Athletics. The vine wall is above the
    // walk. Keep its rise behind the concrete, with an estimated 0.8% grade
    // along the sidewalk between the surveyed driveway approaches.
    if (x > -115 && x < -40 && z > 185.32 && z < 192) {
      const ends = T.MathUtils.smoothstep(Math.min(x + 115, -40 - x), 0, 7)
      const across = T.MathUtils.smoothstep(z, 185.32, 186.3)
        * (1 - T.MathUtils.smoothstep(z, 188.8, 192))
      h = blend(h, -1.49 - .008 * (x + 108), ends * across)
    }
    if (x>=169 && x<=172.3 && z>=-296.7 && z<=-279) h=averyGrade(x,z)
    h = entryGrade(x,z,h)
    // The survey falls into the planted light well beside Cahill. Keep the
    // paved entry at sidewalk level and blend outside its rail and end wall.
    if(x>-81 && x< -50 && z>216 && z<236){
      const side=Math.max(cahillEntry.back-x,x+53,z-232.5)
      const bank=Math.min(lightWell.south-.06-z,lightWell.east-.06-x)
      const edge=Math.max(side,Math.min(1,bank*8)*2.5,218-z)
      h=T.MathUtils.lerp(cahillEntry.floor,h,T.MathUtils.smoothstep(edge,0,2.5))
    }
    // B23 puts the HR terrace near 1.34 and the east walk near .60.
    // Lower the bank below the brickwork only between the cheek walls.
    if (x>211 && x<221 && Math.abs(z+117.44)<5) {
      const edge=Math.min(x-211,221-x,5-Math.abs(z+117.44))
      const bank=1.28-.69*T.MathUtils.clamp((x-214.24)/2.38,0,1)
      h=blend(h,Math.min(bank,h),T.MathUtils.smoothstep(edge,0,1.6))
    }
    return poolGrade(x,z,hallGrade(x,z,courtGround(x, z, bank(pond, x, z, h))))
  }
}
export function groundMesh(ground, makeGrid = terrainBuffers) {
  function axis(lo, hi, fineA, fineB) {
    const a = []
    for (let k = -1000; k < 1000;) {
      a.push(k)
      k += k >= fineA && k < fineB ? 1 : k >= lo && k < hi ? 3 : 14
    }
    a.push(1000)
    return a
  }
  const xs = axis(-409, 360, -80, 25),
    zs = axis(-474, 560, -175, 120)
  // Resolve the vertical garage edges without smoothing over the stairwell.
  for (const x of [-80.1,-80,-79,-78,-77,-76,-75,-74,-73.9,-58.92])
    if (!xs.includes(x)) xs.push(x)
  for(const x of [-228,-223.8,-222,-220]) if(!xs.includes(x)) xs.push(x)
  for(const z of [180.18,184.18,187.18]) if(!zs.includes(z)) zs.push(z)
  // Sharp grade breaks behind the two rails on the Cahill walk.
  xs.push(lightWell.east-.17,lightWell.east)
  zs.push(lightWell.north-.63,lightWell.north,lightWell.south-.17,lightWell.south)
  xs.push(214.24,216.62)
  // Retaining walls either side of the Wilson ramp.
  zs.push(345.48, 354.72, 355.12)
  xs.push(132.5,136.1)
  zs.push(-214.8,-216.6)
  xs.push(152.2,156.7)
  zs.push(183.95,187.55)
  zs.push(185.32,186.3,188.8)
  xs.push(359,359.65,365,367,376)
  zs.push(187.75)
  xs.push(-142.6,-140.6)
  zs.push(-320.1,401.9,405.1)
  pondGrid(xs,zs)
  for(const x of [-102.1,-102,-64]) if(!xs.includes(x)) xs.push(x)
  for(const z of [396.9,397,401.55,401.65]) if(!zs.includes(z)) zs.push(z)
  xs.push(142.64,142.74,144.24,144.34,150)
  zs.push(-44.5,-44.4,-40.2,-40.1,-38.6,-38.5)
  for(const x of [235,239,246,248]) if(!xs.includes(x)) xs.push(x)
  for (const z of [57,61,123.7,127.7]) if (!zs.includes(z)) zs.push(z)
  for (const x of [6,10,16,20,27,28,29,30]) if (!xs.includes(x)) xs.push(x)
  // Vertical terrace wall above the Fairchild lawn.
  xs.push(57.9)
  // Keep the garage landings and the quarter turn on the walking mesh.
  for(let x=188;x<=202;x+=.5) if(!xs.includes(x)) xs.push(x)
  for(let z=-350;z<=-334;z+=.5) if(!zs.includes(z)) zs.push(z)
  xs.sort((a,b)=>a-b)
  zs.sort((a,b)=>a-b)
  return makeGrid(xs, zs, ground, [averyCourt, averyLanding, bridgeRoad(ground), lindeSupport, armsSupport, studySupport, courtSupport, westPatch, entryPatch, tennisApproach, terraceSupport, barnPatch(ground), fieldStairPatch, driveCut])
}
// Batch coplanar basins into one mirror. UVs are metres from each nozzle.
export function basinGeometry(basins) {
  const positions = [], uv = [], indices = []
  const origin = new T.Vector3()
  for (const {x,y,z} of basins) origin.add(new T.Vector3(x,y,z))
  origin.divideScalar(basins.length)
  for (const {x,z,radius,segments} of basins) {
    const start = positions.length / 3
    function vertex(u,v) {
      positions.push(x - origin.x + u, origin.z - z + v, 0)
      uv.push(u,v)
    }
    vertex(0,0)
    for (let i=0; i<segments; i++) {
      const a = i * 2 * Math.PI / segments, r = radius(a)
      vertex(r * Math.cos(a), r * Math.sin(a))
      indices.push(start, start + 1 + i, start + 1 + (i+1)%segments)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  return {geometry, origin}
}

export function pools(scene, b, ground, data, courtyard, nightLight) {
  const auditorium = auditoriumApron(scene, b, ground)
  waterForms(scene, b, level)
  const shader = Reflector.ReflectorShader
  const mosaic = poolMosaic()
  const reflections = []
  let reflecting = false
  function surface(geometry, x, y, z, pond, basins = null, pads = null) {
    const water = new Reflector(geometry, {
      textureWidth: pads ? 384 : basins ? 512 : 768,
      textureHeight: pads ? 240 : basins ? 320 : 480,
      multisample: 0,
      clipBias: 0.001,
      shader: pads ? lilyShader(shader) : {
        ...shader,
        vertexShader:
          'uniform vec4 slosh; uniform float pond, splash, levelDelta; varying vec2 nozzle; varying vec3 poolPoint; varying vec2 tilt;\n' +
          shader.vertexShader.replace(
            'vUv = textureMatrix * vec4( position, 1.0 );',
            `poolPoint=(modelMatrix*vec4(position,1.)).xyz;
            nozzle=uv;
            vec2 amp=splash>0. ? vec2(0.) : mix(slosh.xy,slosh.zw,pond);
            vec2 scale=mix(vec2(.05861,.20087),vec2(.392699),pond);
            vec2 phase=(poolPoint.xz-mix(vec2(-38.9,92.25),vec2(8.,97.),pond))*scale;
            tilt=scale*amp*cos(phase);
            float rise=dot(amp,sin(phase));
            poolPoint.y+=rise;
            // Reflect the surface point about the same plane as the camera
            // so both basins project inside the captured image.
            float h=mix(position.z,levelDelta-position.z-rise,pond);
            vUv = textureMatrix * vec4(position.xy,h,1.);`,
          ),
        fragmentShader:
          'uniform sampler2D mosaic;uniform vec4 sampleBounds;varying vec2 tilt;varying vec3 poolPoint;varying vec2 nozzle;uniform float useView, pond, seconds, splash, night;\n' +
          shader.fragmentShader
            .replace(
              'vec4 base = texture2DProj( tDiffuse, vUv );',
              `
          vec2 plane=poolPoint.xz;
          vec2 p=vUv.xy/max(vUv.w,.001);
          float jet=length(plane-vec2(-22.,92.));
          float ripple=cos(37.*jet)*exp(-abs(jet-1.83)*.84)*(1.-pond);
          vec2 wave=vec2(sin(24.*plane.y+11.*plane.x)+sin(13.*plane.x-7.*plane.y),cos(34.*plane.y+4.*plane.x)+sin(35.*plane.x+11.*plane.y));
          vec3 ray=normalize(cameraPosition-poolPoint);
          float f=pow(1.-max(ray.y,0.),3.);
          vec2 tapUV=p+tilt*.72+wave*.00067+vec2(.002,.004)*ripple;
          // Stay a texel inside the last scissor, including during turns.
          vec2 safeUV=pond>.5?clamp(tapUV,sampleBounds.xy+.002,sampleBounds.zw-.002):tapUV;
          vec4 base=texture2D(tDiffuse,safeUV);
          vec3 deep=mix(vec3(.005,.039,.044),vec3(.021,.042,.028),pond);
          if(splash>0.){
            float d=length(nozzle);
            ripple=cos(28.*d-8.*seconds)*exp(-2.5*abs(d-splash));
            deep=vec3(.012,.088,.113);
            // Pale tiling shows through the shallow Glanville basin.
            if(splash<1.) {
              float foam=exp(-abs(d-splash)*9.)*(.52+.12*wave.y+.11*ripple);
              deep=(vec3(.104,.146,.125)+foam)*mix(1.,.14,night);
              ripple*=1.3-.94*night;
            }
            base=texture2D(tDiffuse,p+wave*.0015+nozzle*.003*ripple);
          }else if(plane.y < -150.){
            vec2 pool=plane+vec2(80.45,166.3);
            float nozzleX=clamp(floor(pool.x/2.3)+.5,-7.5,7.5)*2.3;
            vec2 spray=pool-vec2(nozzleX,0.);
            float r=length(spray);
            ripple=cos(45.*r-9.*seconds)*exp(-2.4*r);
            // Small wakes radiate from the shared splash points. A quiet
            // sheet between them keeps the arcade reflection legible.
            vec2 slope=.005*wave+spray*.14*ripple;
            vec3 below=refract(-ray,normalize(vec3(slope.x,1.,slope.y)),.75);
            vec2 uv=.5+(pool-.38*below.xz/min(-.1,below.y))/vec2(39.7,7.4);
            vec2 size=vec2(textureSize(mosaic,0));
            vec2 tile=uv*size;
            vec2 footprint=max(vec2(.001),fwidth(tile));
            // Keep magnified tile edges crisp. Use the unmodified
            // derivatives for consistent mip levels across grout lines.
            vec2 centered=fract(tile)-.5;
            vec2 edge=max(vec2(0.),.5-abs(centered));
            vec2 offset=sign(centered)*max(vec2(0.),.5-edge/min(footprint,vec2(1.)));
            vec2 tap=(floor(tile)+.5+offset)/size;
            deep=textureGrad(mosaic,tap,dFdx(uv),dFdy(uv)).rgb;
            vec2 grout=smoothstep(.018-footprint*.5,.018+footprint*.5,edge);
            float close=1.-smoothstep(.22,.95,max(footprint.x,footprint.y));
            deep*=mix(1.,.48+.52*grout.x*grout.y,close);
            float impact=exp(-8.*r)*(.49+.12*cos(19.*seconds+nozzleX));
            deep=(deep+vec3(impact))*mix(1.,.068,night);
            ripple*=1.-.75*night;
            base=texture2D(tDiffuse,p+tilt*.72+slope*.047);
          }
          if(plane.y>84. && plane.x>-31. && plane.x<-11.){
            ripple=cos(jet*34.-10.*seconds)*exp(-abs(jet-2.7)*2.3);
          }
          vec3 reflection=mix(deep*1.8,base.rgb,useView);
          if(pond>.5){
            // A turn may expose the edge of a previous reflection. Blend
            // back to soft sky instead of repeating its last column.
            vec2 edge=min(tapUV-sampleBounds.xy,sampleBounds.zw-tapUV);
            float valid=smoothstep(-.009,0.,min(edge.x,edge.y));
            float sky=.12+.38*f+.038*wave.y+.05*sin(plane.x*.84+plane.y*.37);
            deep*=mix(1.,.15,night);
            vec3 ambient=mix(deep,mix(vec3(.18,.32,.41),vec3(.013,.021,.041),night),sky);
            reflection=mix(ambient,base.rgb,useView*valid);
          }
          bool hallPool=pond<.5 && plane.y>80.;
          if(hallPool && useView<.5) {
            float sky=.24+.32*f+.055*wave.y+.07*sin(plane.x*.61+wave.x*.07);
            reflection=mix(deep,vec3(.20,.34,.45),sky);
          }
          float reflectance=splash>0. ? .51+.34*f : hallPool ? .46+.42*f : .18+.59*f;
          if(splash>0. && splash<1.) reflectance=.29+.55*f;
          // The shallow Gene Pool mosaic remains visible through the sky reflection.
          if(splash==0. && plane.y < -150.) reflectance=.115+.49*f;
          float glint=(wave.x+.4*wave.y)*(1.-.93*night*pond);
          vec3 water=mix(deep,reflection,reflectance)+vec3(.001,.001,.0015)*glint+.014*ripple;
          water+=.26*exp(-abs(jet-1.79)*11.)*(.31+.32*abs(wave.y));
        `,
            )
            .replace('blendOverlay( base.rgb, color )', 'water'),
      },
    })
    if (pads) water.material.uniforms.pads = { value: pads }
    else water.material.vertexShader = water.material.vertexShader.replace(
      'modelViewMatrix * vec4( position, 1.0 )',
      'modelViewMatrix * vec4( position + vec3(0.,0.,rise), 1.0 )',
    )
    water.rotation.x = -Math.PI / 2
    water.position.set(x, y, z)
    water.material.uniforms.splash = { value: basins ? (basins.length === 1 ? .31 : 2.25) : 0 }
    water.material.uniforms.seconds = flowTime
    water.material.uniforms.night = nightLight
    water.material.uniforms.slosh = waterMotion
    if (!pads) water.material.uniforms.mosaic = { value: mosaic }
    water.material.uniforms.useView = { value: 0 }
    water.material.uniforms.pond = { value: Number(pond) }
    const stepped = pond && pondMirror(water)
    if (!stepped) water.material.uniforms.levelDelta = { value: 0 }
    scene.add(water)
    // One projected reflection covers both sides of the Hall footbridge.
    const hallPool = !pond && z > 0
    if (hallPool) water.userData.prepareShader = true
    const bounds = basins?.map(({x,y,z})=>new T.Sphere(new T.Vector3(x,y,z),3))
    const frustum = new T.Frustum(), projection = new T.Matrix4()
    // Thin horizontal water surfaces have oversized bounding spheres. Avoid
    // rendering a second campus when only the sphere intersects the camera.
    water.updateMatrixWorld()
    geometry.computeBoundingBox()
    const surfaceBox = geometry.boundingBox.clone().applyMatrix4(water.matrixWorld).expandByScalar(.5)
    if (pond) water.userData.levelAtX = pondLevel
    const crop = poolView(surfaceBox, water.userData.levelAtX)
    water.material.uniforms.sampleBounds = { value: crop.sampleBounds }
    water.userData.reflectedFrustum = cam =>
      !cam.view?.enabled && !waterMotion.value.some(Boolean) ? crop.reflectedFrustum(cam) : null
    const render = water.onBeforeRender
    const lastView = new T.Matrix4(),
      lastLens = new T.Matrix4()
    let lastReflection = -Infinity
    // Share the same tight bounds with the foliage and terrain culler. An
    // inactive pool must not retain every object in its reflected frustum.
    water.userData.inView = (eye, view) => {
      if (!view.intersectsBox(surfaceBox)) return false
      if (pond && eye.y <= pondLevel(eye.x) + .01) return false
      if (pads) return eye.y > y && surfaceBox.distanceToPoint(eye) < 14 &&
        (scene.userData.graphics === 'high' || scene.userData.graphics === 'maximum')
      if (bounds)
        return bounds.some(s => eye.distanceTo(s.center) < 37 && view.intersectsSphere(s))
      return eye.distanceTo(water.position) < (hallPool ? 73 : pond ? 47 : 87)
    }
    reflections.push(water)
    water.onBeforeRender = function (renderer, scene, cam, ...rest) {
      if (reflecting) return
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
      const enabled = renderer.shadowMap.enabled && this.userData.inView(cam.position, frustum)
      this.material.uniforms.useView.value = !enabled ? 0 :
        pads ? 1 - T.MathUtils.smoothstep(surfaceBox.distanceToPoint(cam.position), 7, 14) : 1
      if (!enabled) return
      const now = performance.now()
      // The previous texture matrix still projects onto the same world plane.
      // Larger turns and jumps invalidate the projection immediately.
      if (now - lastReflection < profiles[scene.userData.graphics ?? 'high'].reflection
          && (!stepped || stepped.reusable(cam.position.x))
          && lastLens.equals(cam.projectionMatrix)
          && lastView.elements.every((v,i)=>Math.abs(cam.matrixWorld.elements[i]-v)<(i<12?.07:.6))) return
      if (
        now - lastReflection < 120 &&
        lastView.equals(cam.matrixWorld) &&
        lastLens.equals(cam.projectionMatrix)
      )
        return
      reflecting = true
      for (const other of reflections) other.visible = false
      try {
        const project = () => render.call(this, renderer, scene, cam, ...rest)
        const draw = stepped ? () => stepped.draw(cam.position.x, project) : project
        if (!waterMotion.value.some(Boolean)) crop(scene, cam, draw, water.getRenderTarget())
        else {
          crop.sampleBounds.set(0, 0, 1, 1)
          draw()
        }
        lastView.copy(cam.matrixWorld)
        lastLens.copy(cam.projectionMatrix)
        lastReflection = now
      } finally {
        for (const other of reflections) other.visible = true
        reflecting = false
      }
    }
    reflector(scene, water)
  }
  for (const rim of lilyPonds) {
    const { geometry, x, y, z, shade } = waterLilies(scene, rim)
    surface(geometry, x, y, z, false, null, shade)
  }
  for (const basins of [auditorium, [courtyard]]) {
    const {geometry, origin} = basinGeometry(basins)
    surface(geometry, origin.x, origin.y, origin.z, false, basins)
  }
  surface(new T.PlaneGeometry(2*genePool.halfWidth, 2*genePool.halfDepth),
    genePool.x, genePool.y, genePool.z, false)
  surface(new T.PlaneGeometry(53.6, 15.64, 24, 12), -38.9, level, 92.25, false)
  const ring = pondRing(data)
  if (ring) {
    surface(pondGeometry(ring), 9, -0.52, 94, true)
    rockGarden(b, ring, ground)
    pondBridges(b)
  }
  for (let z of [84.29, 100.2])
    for (const [left, right] of copingRuns)
      b.box((left + right) / 2, level + 0.03, z, right - left, 0.18, 0.37, '#b5a590')
  drawBridgeAprons(b)
  for (let x of [-65.74, -11.92])
    b.box(x, level + 0.03, 92.25, 0.36, 0.18, 16.2, '#b7a998')
  drawBridgeSpan(b, bridgeDeck)
  for (let i = 0; i < 7; i++) {
    const z = -130.24 - 0.47 * i
    b.tread(-22, ground(-22, z) - 0.12, z, 11, 0.43, 0.48, '#dbccb7')
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const x = -22 + s * (5.6 + 0.65 * i),
        z = -133.48 - 0.013 * (x + 22) ** 2
      b.box(
        x,
        ground(x, z) - 0.32,
        z,
        0.68,
        0.92,
        0.51,
        '#bdac92',
        s * 0.027 * Math.abs(x + 22),
      )
    }
  }
}
