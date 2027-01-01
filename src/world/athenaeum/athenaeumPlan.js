// Keep the terrace, the collision grid and both rows of the garden arcade
// on the same opening axes. The west-lawn footage shows a central arch
// aligned with the hall door and three more on each side.
export const gardenStart = 87.7, gardenSpan = 15.6
export const gardenRows = [[309.25, 7], [312.55, 7], [325.35, 5]]
  .map(([x, bays]) => ({ x, bays, pitch: gardenSpan / bays }))
export const gardenRoofs = [310.9, 326.6]
export function gardenCeiling(x,z,pad){
  return z>87.69 && z<103.3 && gardenRoofs.some(cx=>Math.abs(x-cx)<2.385+pad)
}

// Preserve the two broad corner piers. The two intermediate columns on
// the west flank give three equal openings, the first two over a low wall.
// The east return retains the earlier two-bay estimate.
function driveSide(bays, rise) {
  const pitch = (125.35 - 115.45 + 0.65) / bays
  return {
    rise,
    radius: (pitch - 0.65) / 2,
    columns: Array.from({ length: bays - 1 }, (_, i) => 120.4 + (i + 1 - bays / 2) * pitch),
    openings: Array.from({ length: bays }, (_, i) => 120.4 + (i + 0.5 - bays / 2) * pitch),
  }
}
export const westDrive = driveSide(3, 1.72), eastDrive = driveSide(2, 2.65)
// The two narrow stair runs start between the metre waypoints. Keep
// approach lines on the same axes as the rendered treads.
export const stairAxis = side => 321 + side * 3.45

export function driveStairs({x,z}) {
  if (x<316.9 || x>325.1 || z<113.35 || z>118.6) return
  const u = stairAxis(x < 321 ? -1 : 1)
  return [{x:u,z:114.86},{x:u,z:118.625}]
}

const southDrive = { radius: 1.8, rise: 2.15, openings: [321] }
const spring = 4.22, beams = 7.09

// The clear half-width of `pointed` in athenaeumShapes, solved for height.
// It is repeated here to keep three.js out of the collision grid.
function throughArch({ radius, rise, openings }, along, height) {
  const up = Math.max(0, height - spring)
  if (up >= rise) return false
  const c = (rise * rise - radius * radius) / (2 * radius)
  const half = Math.sqrt((radius + c) ** 2 - up * up) - c
  return openings.some((v) => Math.abs(along - v) < half)
}

// Above head height only the arched walls, the timber ceiling and the
// hanging lantern interrupt the porch.
function upperDrive(x, z, height, clearance) {
  if (height + clearance >= beams) return false
  if (x < 316.95) return throughArch(westDrive, z, height)
  if (x > 325.04) return throughArch(eastDrive, z, height)
  if (z > 126.67) return throughArch(southDrive, x, height)
  return height < 4.9 || height > 6.15 || Math.hypot(x - 319.1, z - 118.9) > 0.385
}

// The elevated porch covers an open drive. Both outer aisles climb
// to the front door. The cut stone steps, posts, rails and pots each
// have their own height-aware support or contact.
export function underDrive(x, z, height, clearance = 0) {
  if (z < 113.98) return false
  if (height >= 3.5) return upperDrive(x, z, height, clearance)
  if (z <= 118) {
    if (z < 115.45) return x > 316.95 && x < 325.05
    if (x < 316.95) return height > 1.09
    return x < 325.05
  }
  if (x < 317.16) {
    if (z > 126.53) return false
    return z > westDrive.columns[1] || height > 1.09
  }
  if (x > 324.84) return Math.abs(z - eastDrive.columns[0]) >= .45 && z <= 126.53
  return true
}
