// The open weight room sits on the east edge of the track. Align both
// doors with the C45 paving, whose long sides run 29 cm north in 18.20 m.
export const barnBase = -4.66
export const barnYaw = Math.atan2(.29,18.2)
const c = Math.cos(barnYaw), s = Math.sin(barnYaw)

export function barnPoint(u, v) {
  return [-13.19 + u*c + v*s, 465.985 - u*s + v*c]
}

export function barnLocal(x, z) {
  const dx = x + 13.19, dz = z - 465.985
  return [dx*c - dz*s, dx*s + dz*c]
}

// Retain the fall toward the garden beyond the retaining wall. Extra
// samples apply to this corner only, not whole strips across the map.
export const barnPatch = height => ({
  left:-27, right:-1, north:456, south:477, xs:[-3.85,-3.2,-2.6], zs:[458,460.6,471.3,472,473],
  height: (x,z) => height(x,z),
})

export function barnGrade(x,z,height) {
  const a = Math.max(0, Math.min(1, (x+26)/3, (-1.85-x)/2, (z-458)/2.6, (473.3-z)/2))
  return height + (barnBase-height) * a*a*(3-2*a)
}

// Leave the surrounding canopy, but keep the steel shell, shade and both
// approaches clear. Do this after layout so no other tree changes seed.
export function onBarn(x,z) {
  return x>-34.4 && x< -3.6 && z>460.3 && z<471.68
}

// Metres along the slab, width, depth and bottom/top above the rubber.
// West is split by the personnel door and the large open shutter.
export const barnWalls = [
  [0,-5.01,18.2,.16,-1.7,3.66], [0,5.01,18.2,.16,-1.7,3.66],
  [9.02,0,.16,9.9,-1.7,3.8],
  [-9.02,-4.23,.16,1.56,-.2,3.75],
  [-9.02,-1.25,.16,1.92,-.2,3.78],
  [-9.02,4.41,.16,1.2,-.2,3.72],
  [-9.02,-2.83,.16,1.24,2.22,3.78],
  [-9.02,1.76,.16,4.10,2.89,3.78],
]

// Approximate occupied volumes, including plates at each end of a bar.
// Retain a through aisle between the red cage and the loaded machines.
export const presses = [-5.62,-2.66,.3,3.26]
export const benches = [[3.3,-2.88],[6.25,-1.12]]
export const barnGear = [
  [-3.36,-3.75,6,2.16,2.85],                // open rig
  [4.62,-4.48,7.88,.78,1.09], [8.46,-2.13,.85,4.36,1.09],
  [8.19,.63,1.24,1.18,1.75], [7.91,2.91,1.7,2.2,2.22],
  ...benches.map(([u,v])=>[u,v,1.48,.58,.53]),
  ...presses.map(u=>[u,3.62,2.2,2.45,2.53]),
  [-5.42,.16,1,.74,1.03], [-2,.52,1.52,1.8,1.36],
  [1.36,.23,.39,1.36,.83],
]

// Three sections through the fabric from the track to the two doors.
// Interpolate the high NW and low SW tether rather than a level awning.
export const flyLeft = -34, flyRight = -22.68, flyNorth = 461, flySouth = 471.25
const fly = [[3.59,3.1,2.48],[2.6,3.06,2.73],[2.29,3.27,3.03]]
const mix = (a,b,t) => a+(b-a)*t
export function sailHeight(i,j) {
  const col = i<.5 ? 0 : 1, row = j<.5 ? 0 : 1
  const at = r => mix(fly[r][col],fly[r][col+1],2*i-col)
  return mix(at(row),at(row+1),2*j-row)
}
export function sailSpans(draw) {
  const x = i => mix(flyLeft,flyRight,i/6), z = j => mix(flyNorth,flySouth,j/6)
  const corner = (i,j) => [x(i),barnBase+sailHeight(i/6,j/6),z(j)]
  for (let i=0;i<6;i++) for (let j=0;j<6;j++)
    draw(corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j))
}

export function barnSolids(contact) {
  function panel(u,v,w,d,lo,hi,wall=false) {
    const [x,z] = barnPoint(u,v)
    contact(x,z,w,d,barnYaw,barnBase+lo,barnBase+hi,wall)
  }
  for (const part of barnWalls) panel(...part,true)
  panel(0,0,18.54,10.46,3.54,3.9,true)
  for (const [u,v,w,d,h] of barnGear) panel(u,v,w,d,0,h)
  for (const i of [0,1]) for (const j of [0,1])
    contact(i?flyRight:flyLeft,j?flySouth:flyNorth,.13,.13,0,barnBase-1,barnBase+sailHeight(i,j))
  sailSpans((a,b,c,d)=>{
    const y = [a[1],b[1],c[1],d[1]]
    contact((a[0]+c[0])/2,(a[2]+c[2])/2,c[0]-a[0],c[2]-a[2],0,Math.min(...y)-.03,Math.max(...y)+.03)
  })
}
