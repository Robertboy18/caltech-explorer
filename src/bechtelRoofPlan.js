// Heights relative to Bechtel's 4.01 m base in campus coordinates.
const residence = levels => ({ cap: levels * 3.67 + .13 })
const upper = residence(3), lower = residence(2)
const hall = { cap: 5.52 }

// LA B23 supplies heights and slopes. The Facilities image resolves the
// north–south panel orientation, checkable against the May 2024 NAIP
// footprints. Pitch and counts are estimates, especially at the steps
// of each bank. Keep at least 9 cm of space at the low edge of a rack.
const pitch = { x: 1.01, z: 1.94 }
export const solarBanks = [
  ['NW1', 16.10, 0.086, 25.05, -330.70, 11, 2, upper],
  ['NW2', 16.15, 0.091, 35.35, -331.77, 9, 2, upper],
  ['NW3', 16.15, 0.084, 59.05, -330.40, 20, 2, upper],
  ['NW4', 16.05, 0.089, 59.95, -324.28, 18, 3, upper],
  ['NE1', 16.04, 0.092, 88.20, -335.55, 19, 2, upper],
  ['NE2', 16.08, 0.088, 86.65, -329.44, 15, 3, upper],
  ['NE3', 16.01, 0.096, 96.32, -328.40, 4, 2, upper],
  ['W1', 12.60, 0.094, 23.60, -309.74, 5, 3, lower],
  ['W2', 12.60, 0.083, 31.87, -309.74, 5, 3, lower],
  ['W3', 12.62, 0.080, 27.64, -302.70, 13, 3, lower],
  ['W4', 12.61, 0.063, 27.64, -295.48, 13, 3, lower],
  ['E2', 16.11, 0.084, 110.44, -319.23, 6, 2, upper],
  ['E3', 16.16, 0.086, 110.44, -311.31, 6, 3, upper],
  ['E4', 16.13, 0.094, 110.44, -304.12, 6, 3, upper],
  ['P1', 9.79, 0.082, 75.60, -293.22, 15, 2, hall],
  ['P4', 9.67, 0.077, 86.75, -292.20, 7, 1, hall],
  ['P2', 9.76, 0.089, 81.00, -288.14, 25, 3, hall],
  ['P3', 9.65, 0.074, 77.45, -281.89, 22, 2, hall],
].map(([name, y, slope, x, z, cols, rows, { cap }]) => {
  const w=cols*pitch.x, d=rows*pitch.z
  const top=Math.max(y-4.01, cap+.09+d*slope/2)
  return {name, x, z, w, d, cols, rows, slope, bottom:cap, top}
})

// The Facilities aerial resolves a short crosspiece between W1 and W2.
// The uprights face north. Three portrait modules fit the join, with its
// centre height constrained by the survey (12.43 m above campus datum).
const westA = solarBanks.find(p => p.name === 'W1')
const westB = solarBanks.find(p => p.name === 'W2')
export const westTie = {
  name: 'W1–W2', x: (westA.x + westB.x) / 2,
  z: westA.z + pitch.z,
  w: westB.x - westA.x - (westA.w + westB.w) / 2 - .01, d: pitch.z,
  cols: 3, rows: 1, bottom: lower.cap, top: 12.43 - 4.01, slope: .087,
}

// Two more modules project from the middle row of NW4.
const nw = solarBanks.find(p => p.name === 'NW4')
export const westTab = {
  ...nw, name: 'NW4 west', x: nw.x - nw.w/2 - pitch.x - .01,
  cols: 2, rows: 1, w: pitch.x*2, d: pitch.z,
}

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

// Silver ducts on the southwest wings, from the 2026 Facilities aerial and
// LA B23. SW-A and SW-B meet at an elbow. SW-C is a separate run. Survey
// returns put all three tops within 2 cm of 9.04 m above the 4.01 m base.
// The .9 m width and the depth of the casing are estimates.
export const ductDepth=.7
export const residenceDucts = [
  ['SW-A', 23.70, -286.675, .90, 8.35],
  ['SW-B', 27.075, -290.40, 5.85, .90],
  ['SW-C', 33.00, -279.70, 18.00, .90],
].map(([name, x, z, w, d]) => ({ name, x, z, w, d, bottom: lower.cap, top: 9.04 }))

// Tilting a solid rail pushes its lower edge slightly north of the
// measured plane. Keep the outer face in the flight envelope, too.
export const trayDepth=.054, frameDepth=.092
export const residenceEquipment = [...solarBanks,westTie,westTab,...roofServices,...eastRacks,...residenceDucts].map(p=>{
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
