import { fieldStair } from './world/fieldStair'
import { driveFacing, driveGrade, driveSolids } from './world/parkingDrive'
import { parkingCrossing } from './world/parkingCrossing'

const clamp = x => Math.max(0, Math.min(1, x))
export function fieldGrade(x, z, h) {
  if (x < -105 || x > -49 || z < 282 || z > 415) return h
  if (z <= 393 && x >= -65 && x <= -59) {
    const weight = clamp((z-282)/20)*clamp((x+65)/2)
    h += weight * (-2.89 - .009*(z-300) - h)
  }
  // Keep a level crossing between the open east gate and the sidewalk.
  if (z >= 360 && z <= 363 && x > -59 && x <= -53)
    h = -3.43 - .13*(x+59)
  return driveGrade(x,z,h)
}

export function garageFront(b, ground) {
  fieldStair(b)
  driveSolids((x,z,w,d,angle,lo,hi,color)=>
    color && b.beam(x,(lo+hi)/2,z,w,hi-lo,d,color,angle))
  driveFacing(b)
  parkingCrossing(b,ground)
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
}
