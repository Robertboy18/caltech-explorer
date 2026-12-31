import { fieldStair } from './world/fieldStair'

// The survey samples the driveway under the roof. Separate it from the
// playing surface and plaza. Stair dimensions and bay spacing are estimates.
const deck = -3.76
const clamp = x => Math.max(0, Math.min(1, x))
export function fieldGrade(x, z, h) {
  if (x < -105 || x > -53 || z < 282 || z > 415) return h
  if (z <= 393 && x >= -65 && x <= -59) {
    const weight = clamp((z-282)/20)*clamp((x+65)/2)
    h += weight * (-2.89 - .009*(z-300) - h)
  }
  // Keep a level crossing between the open east gate and the sidewalk.
  if (z >= 360 && z <= 363 && x > -59)
    h = -3.43 - .13*(x+59)
  if (z < 390) return h
  if (x>=-102 && x<=-64 && z>=397 && z<=401.55) return -6.52
  // The lower driveway continues beneath the south slab at its west end.
  if (x>=-102 && x<=-84 && z>401.55 && z<404.55) return deck-2.76*(404.55-z)/3
  if (x >= -80 && x <= -74 && z >= 402 && z <= 405)
    return deck - Math.min(3.04, (-74-x)*.608)
  const weight = Math.min(clamp((x+105)/5),clamp((415-z)/5),clamp((z-390)/3))
  if (x <= -65) {
    // Backfill slopes beneath the final slab at the headwall.
    const drop = z >= 396 && z <= 408 ? 2.76*clamp((x+67)/3) : 0
    return h + weight*(deck-drop-h)
  }
  if (z >= 396 && z <= 408) {
    const ramp = -6.52 + .235*(x+64)
    return h + clamp((-53-x)/3)*(ramp-h)
  }
  return h
}

export function garageFront(b, ground) {
  fieldStair(b)
  // Carry the lane paving across the edge of the imported grass polygon.
  b.box(-83,-6.56,399.275,38,.12,4.55,"#9c9a93")
  for(const z of [397.28,401.27]) b.box(-83,-6.49,z,37.8,.025,.1,"#fff3ce")
  b.box(-93,deck-.15,403.1,18,.3,3.1,"#cebfae")
  b.box(-65.5,deck-.15,404.775,3,.3,6.45,'#cebfae')
  for(const z of [396.9,401.65]) b.box(-83,deck-1,z,38,3.7,.2,'#ac9e89')
  b.box(-102,deck-1,399.25,.2,3.7,4.8,'#ac9e89')
  const concrete = '#b4ab9b'
  // The field-side fascia and the recessed ventilation openings beneath it.
  for (let z=309; z<390; z+=3) {
    if (z>=357 && z<366) continue
    const y=ground(-59,z+1.5)
    b.box(-58.89,y-.23,z+1.5,.36,.46,3,concrete)
    b.box(-58.86,y-1.9,z+1.5,.13,3,3,'#27292a')
    b.box(-58.76,y-1.89,z,.34,3.18,.36,concrete)
    for (const h of [1.52,1.76,2])
      b.box(-58.75,y-h,z+1.5,.08,.055,3,'#787875')
  }
  b.box(-55.9,-3.99,361.5,6.2,.4,3,'#ac9e89')
  // Sheltered stair with an open east end, solid back and low parapets.
  for(const s of [-1,1]){
    const z=403.5+s*1.55
    b.box(-77,deck-1.05,z,6.35,3.86,.24,concrete)
    for (const x of [-80,-77,-74])
      b.box(x,deck+1.54,z,.24,3.08,.24,'#e4d3b8')
    b.box(-77,deck+3.22,403.5+s*1.04,7.34,.18,2.19,'#a55132',0,0,s*.29)
    b.box(-77,deck+2.9,z,6.5,.22,.28,'#694635')
    b.box(-76.5,deck-.55,403.5+s*1.28,5.75,.08,.08,'#47443e',0,.55)
  }
  b.box(-80,deck,403.5,.22,6.1,3.26,concrete)
  b.box(-79.87,deck-1.87,403.5,.08,2.31,1.94,'#383834')
  b.box(-79.8,deck-.62,403.5,.12,.13,1.2,'#fff2ca')
}

export function garageSteps(b) {
  for(let i=0;i<16;i++)
    b.tread(-74.15625-i*.3125,deck-.1-i*.19,403.5,.313,.2,3,'#c6baaa')
  b.tread(-79.5,deck-3.14,403.5,1,.2,3,'#aaa397')
}

export function garageWall(x,z,pad) {
  if(x>=-102.1-pad && x<=-64+pad && z>=396.8-pad && z<=401.75+pad &&
    (x<=-101.9+pad || z<=397+pad || z>=401.55-pad)) return true
  if(Math.abs(x+64)<.45+pad && z>401.55-pad && z<408+pad) return true
  // Retaining walls flanking the P3 driveway.
  if (x >= -64.25-pad && x <= -55.55+pad && Math.abs(Math.abs(z-402)-5.74)<.235+pad) return true
  return x>=-80.12-pad && x<=-73.88+pad && Math.abs(z-403.5)<=1.67+pad &&
    (x<=-79.89+pad || Math.abs(z-403.5)>=1.4-pad)
}
