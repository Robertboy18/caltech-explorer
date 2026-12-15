// Upper floors overhang the passage and the open southeast seating area.
export const westGlass = -178.38
export const southEntry = -81.48
export const eastWall = -167.34
export const southReturn = -79.885
export const northCurve = x => -114.62 + 1.27 * Math.cos(((x + 204.76) * Math.PI) / 6.07)
export const seating = [[-169.65,-82.6],[-169.65,-78.6],[-168.3,-74.9],[-164.5,-75.3]]

export function resnickOpen(x,z) {
  if (x <= westGlass) return (z < -113 && z < northCurve(x)) || (x > -202 && z > southEntry)
  return x < eastWall || z > southReturn
}

// Fit the low name wall to the north end of the Wilson planting island.
export const wilsonRim = x => -113.5 + .092*(x+228.6)**2
