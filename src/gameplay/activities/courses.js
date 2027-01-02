// Head-to-head race courses: a start line and gates in order, x and z in
// metres, checked against the room's obstacle mask. The room referees with the
// same table.
export const courses = {
  dash: {
    name: 'Track dash',
    mode: 'walk',
    start: [-150, 539],
    gates: [[-107, 539], [-63, 539]],
  },
  bikes: {
    name: 'Track lap by bike',
    mode: 'bike',
    start: [-115, 538.5],
    // Along the straight, so that riders abreast start level.
    heading: [1, 0],
    gates: [[-30, 502.7], [-115, 467.3], [-198.5, 502.7], [-115, 538.5]],
  },
  carts: {
    name: 'Industrial Area cart run',
    mode: 'cart',
    // Where the drive to the start ends, with both Industrial Area bays behind it.
    start: [159, -112],
    gates: [[141, -142], [136, -196], [85, -206], [36, -206]],
  },
  // No ground to cover: five shots each at the gym's one station.
  hoops: { name: 'Quantum Hoops shoot-out', mode: 'hoops' },
}

// Metres that count as being at the start and through a gate, and how far past
// the start point a racer may wait. Carts come from bays side by side.
export const radius = {
  walk: { start: 6, ahead: 2, gate: 4 },
  bike: { start: 8, ahead: 2, gate: 5 },
  cart: { start: 14, ahead: 3, gate: 7 },
}

/** On the line: near the start and not past it, so nobody gets a head start. */
export function onStart({ mode, start, gates, heading }, { x, z }) {
  const [dx, dz] = heading ?? [gates[0][0] - start[0], gates[0][1] - start[1]]
  const ahead = ((x - start[0]) * dx + (z - start[1]) * dz) / Math.hypot(dx, dz)
  return Math.hypot(x - start[0], z - start[1]) <= radius[mode].start && ahead <= radius[mode].ahead
}
