// P3 northeast entrance, across from the middle of the Athletics courts.
// Facilities puts the recess between z=276.85 and 287.93. The LA B23
// canopy slopes about 1:3 across the lane, with a north–south ridge.
// The visible flights and two breaks in grade are estimates. The
// underground garage beyond the lower landing isn't part of this visit.
export const apron = -2.81, landing = apron-1.3, lower = landing-1.3
export const stair = {
  west:-57.875, turn:-56.625, start:-54, east:-52.75,
  north:283, middle:284.625, south:286.25,
}
export const canopy = {
  x:-55.64, z:284.47, ridge:1.42, fall:.336, span:6.94, depth:6.82,
  columns:[-58.36,-52.97], rows:[281.54,287.28],
}
export const tower = { x:-55.66, z:278.76, w:6.64, d:4.45, top:2.35 }
export const lamps = [282.82,286.02]
export const basket = [-54.35,282.28]
const { west, turn, start, east, north, middle, south } = stair
const bottom = lower-.19

// Remove the ground behind the concrete risers. A pair of grade lines
// immediately inside the retaining walls keeps the sidewalk level.
export const fieldStairPatch = {
  left:-60, right:-51, north:279, south:291,
  xs:[west-.024,west,start-.02,start,east,east+.024,-58.76,-52.12],
  zs:[north-.024,north,middle-.024,middle,south,south+.024,281.25,287.6],
  height(x,z,original) {
    if (x< -58.77 || x> -52.1 || z<281.24 || z>287.61) return original(x,z)
    if (x>=west && x<=east && z>=north && z<=south &&
        (z>=middle || x<start)) return bottom
    return apron
  },
}

export function descend(b) {
  const tread = (l,r,n,s,top) =>
    b.tread((l+r)/2,(top+bottom)/2,(n+s)/2,r-l,top-bottom,s-n,'#c5bdb1')
  const run=(start-turn)/7, rise=(apron-landing)/8
  for (let i=0;i<7;i++) {
    const x=start-i*run
    tread(x-run,x,north,middle,apron-rise*(i+1))
    tread(x-run,x,middle,south,lower+rise*(i+1))
  }
  tread(west,turn,north,south,landing)
  tread(start,east,middle,south,lower)
}

// Continuous rail envelopes down to the facing concrete. Leave 1.25 m
// between the centre rail and the west rail to turn on the landing.
export function stairPanels(box) {
  const panel = (x,z,w,d,lo,hi) => box(x,z,w,d,0,lo,hi)
  const h=apron+1.05
  for (const z of [north,south]) panel((west+east)/2,z,east-west,.068,bottom,h)
  panel(west,(north+south)/2,.068,south-north,bottom,h)
  panel(east,(middle+south)/2,.068,south-middle,bottom,h)
  panel((turn+east)/2,middle,east-turn,.068,bottom,h)
  panel(tower.x,tower.z,tower.w,tower.d,apron-.4,tower.top)
  for (const x of canopy.columns) for (const z of canopy.rows) {
    panel(x,z,.614,.614,apron-.35,apron+1.08)
    panel(x,z,.436,.436,apron+1.08,.11)
  }
  panel(...basket,.53,.53,apron-.04,apron+.94)
  const {x,z,depth,ridge,span,fall}=canopy
  for (const v of lamps) panel(x,v,.35,.35,ridge-.472,ridge-.11)
  const width=span/24
  for (let i=-12;i<12;i++) {
    const offset=(i+.5)*width, cap=ridge-Math.abs(offset)*fall
    panel(x+offset,z,width,depth,cap-.285,cap+.064)
  }
  for (const u of canopy.columns) panel(u,z,.22,5.95,apron+2.58,.17)
  for (const v of canopy.rows) panel(x,v,5.61,.22,apron+2.58,.17)
}

// Original ornamentals were scattered over what looked like open grass.
export function onFieldStair(x,z) {
  return x> -60 && x< -50 && z>275.6 && z<288.78
}
