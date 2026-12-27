// Heights relative to Bechtel's 4.01 m base in campus coordinates.
const residence = levels => ({ cap: levels * 3.67 + .13 })
const upper = residence(3), lower = residence(2)
const hall = { cap: 5.52 }

// Module pitch used by solar() in commons.js.
export const pitch = { x: 1.71, z: 1.07 }

// Centres fitted to the May 7, 2024 NAIP aerial, with roofs from LA B23.
// Column and row counts are estimated from each bank's extent. Uncertain
// dark racks are left out. E3 crosses from the east link onto the wing.
// Each fit uses the central 82% of a bank in depth, 86% across.
// Pitches on the smaller banks are less certain. Leave 9 cm minimum
// for the rack where returns merge with the top of the dining lid.
export const solarBanks = [
  ['NW1', 16.10, 0.086, 25.05, -330.70, 7, 3, upper],
  ['NW2', 16.15, 0.091, 35.35, -331.77, 5, 3, upper],
  ['NW3', 16.15, 0.084, 59.05, -330.40, 12, 3, upper],
  ['NW4', 16.05, 0.089, 59.95, -324.28, 11, 5, upper],
  ['NE1', 16.04, 0.092, 88.20, -335.55, 11, 3, upper],
  ['NE2', 16.08, 0.088, 86.65, -329.44, 9, 5, upper],
  ['NE3', 16.01, 0.096, 96.10, -328.40, 2, 3, upper],
  ['W1', 12.60, 0.094, 23.60, -309.74, 3, 5, lower],
  ['W2', 12.60, 0.083, 31.87, -309.74, 3, 5, lower],
  ['W3', 12.62, 0.080, 27.64, -302.70, 8, 5, lower],
  ['W4', 12.61, 0.063, 27.64, -295.48, 8, 5, lower],
  ['E2', 16.11, 0.084, 110.44, -319.23, 4, 3, upper],
  ['E3', 16.16, 0.086, 110.44, -311.31, 4, 5, upper],
  ['E4', 16.13, 0.094, 110.44, -304.12, 4, 5, upper],
  ['P1', 9.79, 0.082, 75.60, -293.22, 9, 3, hall],
  ['P4', 9.67, 0.077, 86.75, -292.20, 4, 1, hall],
  ['P2', 9.76, 0.089, 81.00, -288.14, 15, 5, hall],
  ['P3', 9.65, 0.089, 77.45, -281.89, 13, 3, hall],
].map(([name, y, slope, x, z, cols, rows, { cap }]) => {
  const w=cols*pitch.x, d=rows*pitch.z
  const top=Math.max(y-4.01, cap+.09+d*slope/2)
  return {name, x, z, w, d, cols, rows, slope, bottom:cap, top}
})

// Pale service volumes in the same aerial. Bottom and top are relative to
// the building base, for drawing and for flight collisions. Their heights
// above the roof cap are approximate. G-A crosses the joint of two wings.
export const roofServices = [
  ['NW-A', 35.60, -326.10, 6.40, 2.50, 1.8, upper],
  ['NW-B', 43.35, -325.33, 3.20, 3.30, 1.7, upper],
  ['NW-C', 31.58, -322.60, 3.30, 2.70, 1.3, upper],
  ['NE-A', 107.18, -336.35, 11.80, 3.80, 1.7, upper],
  ['NE-B', 111.70, -329.15, 4.10, 1.60, 1.7, upper],
  ['G-A', 39.00, -282.95, 8.50, 2.40, 1.9, lower],
  ['E-A', 106.45, -288.40, 1.90, 3.60, 1.6, upper],
].map(([name, x, z, w, d, rise, { cap }]) => ({
  name, x, z, w, d, bottom: cap, top: cap + rise,
}))

// Dark, steeply raked frames, with high returns on the north ends.
// The flight survey establishes the peak but not what the frames hold.
export const eastRacks = [
  ['E-B', 104.00, -281.05, 5.65, 2.00, 2.4, upper],
  ['E-C', 111.70, -281.05, 5.65, 2.00, 2.5, upper],
  ['E-D', 111.70, -286.60, 5.65, 2.00, 2.5, upper],
].map(([name, x, z, w, d, rise, { cap }]) => ({
  name, x, z, w, d, bottom: cap, top: cap + (rise+.42)/2, slope: (rise-.42)/d,
}))

// Tilting a solid rail pushes its lower edge slightly north of the
// measured plane. Keep the outer face in the flight envelope, too.
export const trayDepth=.054, frameDepth=.092
export const residenceEquipment = [...solarBanks,...roofServices,...eastRacks].map(p=>{
  const slope=p.slope??0
  const thickness=p.cols?trayDepth:frameDepth
  const extra=thickness*.5*slope/Math.hypot(1,slope)
  return {...p,slope,extent:p.d/2+extra}
})
export const residencePeak = Math.max(...residenceEquipment.map(p=>p.top + p.slope*p.d/2))

// Match the Float32 corners sent to the GPU at campus coordinates.
const vertexTolerance = .000025
export function equipmentHeight(equipment,x,z) {
  if (!equipment) return
  for (const p of equipment) {
    if (Math.abs(p.x-x)>p.w/2+vertexTolerance || Math.abs(p.z-z)>p.extent+vertexTolerance) continue
    return p.top + p.slope*Math.min(p.d/2,Math.max(-p.d/2,p.z-z))
  }
}
