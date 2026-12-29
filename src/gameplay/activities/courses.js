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
    gates: [[-30, 502.7], [-115, 467.3], [-198.5, 502.7], [-115, 538.5]],
  },
  carts: {
    name: 'Industrial Area cart run',
    mode: 'cart',
    start: [168.5, -112],
    gates: [[141, -142], [136, -196], [85, -206], [36, -206]],
  },
  // No ground to cover: five shots each at the gym's one station.
  hoops: { name: 'Quantum Hoops shoot-out', mode: 'hoops' },
}

// Metres that count as being on the start line, and through a gate. Carts
// start side by side from their bays.
export const radius = {
  walk: { start: 6, gate: 4 },
  bike: { start: 8, gate: 5 },
  cart: { start: 14, gate: 7 },
}
