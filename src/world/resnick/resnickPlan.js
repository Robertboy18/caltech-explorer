// Upper floors overhang the passage and the open southeast seating area.
export const westGlass = -178.38
export const southEntry = -81.48
export const eastWall = -167.34
export const southReturn = -79.885
export const northCurve = x => -114.62 + 1.27 * Math.cos(((x + 204.76) * Math.PI) / 6.07)
// The north corner of the Wilson end leans back as it rises, which gives the
// prow seen from the street. The screen beside it follows and dies out at
// `east`, on a bay line. The 3 m lean at the roof is an estimate.
export const prow = { west: -215.52, east: -204.8, lean: 0.17 }
export const prowLean = (x, v) =>
  prow.lean * v * Math.min(1, Math.max(0, (prow.east - x) / (prow.east - prow.west)))
export const seating = [[-169.65,-82.6],[-169.65,-78.6],[-168.3,-74.9],[-164.5,-75.3]]

export function resnickOpen(x,z) {
  if (x <= westGlass) return (z < -113 && z < northCurve(x)) || (x > -202 && z > southEntry)
  return x < eastWall || z > southReturn
}

// Move the sign around the surveyed Wilson island towards the street.
export function wilsonRim(u, radius=9.55){
  const angle=1.26+u/9.55
  return [-224.7-radius*Math.sin(angle),-104.4-radius*Math.cos(angle)]
}
export function wilsonWall(x,z,pad){
  const angle=Math.atan2(-224.7-x,-104.4-z)
  return Math.abs(angle-1.26)<(4.5+pad)/9.55 &&
    Math.abs(Math.hypot(x+224.7,z+104.4)-9.55)<pad+.21
}
