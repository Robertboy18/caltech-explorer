// P3 south vehicle approach. Facilities driveway polygons 1465 and
// 1840 bound the two lanes. In B23 both descend together. The median
// grade is 10.1 percent from x=-60 to -95 with flatter ends.
export function driveHeight(x) {
  if (x < -95) return -8.215 + (x+95)*.06
  if (x <= -60) return -6.70 + (x+80)*.101
  if (x <= -54) return -4.68 + (x+60)*.074
  return -4.236 + (x+54)*.034
}

export const marker = [-51.85,393.55]
const west = -98.92, north = 399.19, south = 407.68
const end = -55.5
const gantry = -59.8
export function driveGrade(x,z,h) {
  if (x < -105 || x > -49 || z < 390 || z > 414) return h
  const grade = driveHeight(x)
  if (x > west && x <= -51 && z >= north-.2 && z <= south) return grade
  if (x > west && x < -59.5 && z >= 397 && z <= north) return grade-.12
  // Keep the top of the drive level with the sidewalk and restore the
  // apron around the deep slot, which the one metre survey smears out.
  if (x >= -51) return h
  if (x <= -59.5 && z >= 393 && z < 397) return -3.76
  if (x > -59.5 && z < 399 && z >= 396) return grade
  if (z >= 396 && z <= 411 && x >= -102) return -3.96
  return h
}

export const driveCut = {
  left:-101, right:-49, north:390, south:411,
  xs:[west-.1,west+.1],
  zs:[south-.12],
  height(x,z,original) { return driveGrade(x,z,original(x,z)) },
}

// Narrow, opaque ends. The car park beyond the surveyed opening is
// outside the visit. Profiles follow the two exposed retaining walls.
export function driveSolids(emit) {
  function block(x,z,w,d,lo,hi,color) {
    emit(x,z,w,d,0,lo,hi,color)
  }
  block(west,402.47,.32,10.96,-8.85,-3.91,'#373837')
  block(west,402.47,.41,11.03,-4.08,-2.85,'#b7aa95')
  block(-59.76,397.63,.57,3.41,-5.45,-3.15,'#b9ab95')
  // The slot against the pitch ends below the fence line.
  block((west-59.58)/2,396.95,-59.58-west,.29,-8.83,-3.61,'#c3b69c')
  // Collision envelopes only. Exposed faces and coping are continuous
  // slopes rather than boxes with a step every metre and a half.
  for (let a=west;a<end;a+=1.5) {
    const b=Math.min(end,a+1.5), x=(a+b)/2
    const lo = driveHeight(a)-.36
    block(x,north,b-a,.30,lo,driveHeight(x)+1.18)
  }
  block((west+end)/2,south,end-west,.43,-8.86,-2.76)
  // The road passes beneath the beam, with a hanging clearance bar.
  const mid=(north+south)/2
  for(const z of [north,south])
    block(gantry,z,.36,.28,-4.42,-1.43,'#afbec0')
  block(gantry,mid,.391,south-north,-1.78,-1.43,'#a1b0b1')
  block(gantry,mid,.158,south-north-.64,-2.107,-1.955,'#e1b744')
  for (const z of [400.28,406.59])
    block(gantry,z,.032,.032,-2.01,-1.76,'#65604c')
  block(...marker,.48,.14,-5.1,-2.45)
}

const rail = '#ad5533'
export function driveFacing(b) {
  // The low retaining wall follows the uphill lane beside the lightwell.
  // Hide the seams of successive spans in the coarse survey grid.
  let x=west
  for(const X of [-95,-60,end]) {
    const y=driveHeight(x), Y=driveHeight(X)
    const angle=Math.atan2(Y-y,X-x), length=Math.hypot(Y-y,X-x)
    const beam=(h,w,d,c)=>b.beam((x+X)/2,(y+Y)/2+h,north,length+.014,w,d,c,0,angle)
    beam(.23,1.81,.30,'#d5b995')
    beam(1.127,.096,.344,'#e5c7a2')
    x=X
  }
  // Clipped hedge behind an orange metal guard on the high side.
  const mid=(west+end)/2, w=end-west
  b.beam(mid,-6.27,south,w,5.07,.421,'#c6a887')
  b.beam(mid,-3.716,south,w,.088,.457,'#dac2a1')
  for(const y of [-2.80,-3.04,-3.28,-3.52])
    b.beam(mid,y,south,w,.052,.051,rail)
  for(let i=0;i<=20;i++) b.beam(west+.041+(w-.082)*i/20,-3.24,south,.069,.96,.069,rail)
  for(const z of [north,south]) {
    b.beam(gantry,-3.755,z,.564,1.327,.549,'#d9c4a3')
    b.beam(gantry,-3.088,z,.589,.089,.578,'#ddceb6')
  }
}
