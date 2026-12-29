// Head-to-head race courses: a start line and gates in order, x and z in
// metres, on mapped ways. The room referees with the same table.
export const courses = {
  dash: {
    name: 'Olive Walk dash',
    mode: 'walk',
    start: [-86, 100.5],
    gates: [[-50, 100.6], [-13, 100.8]],
  },
  bikes: {
    name: 'Olive Walk bike race',
    mode: 'bike',
    start: [-86, 100.5],
    gates: [[-13, 100.8], [31.7, 105.1], [107, 105.4], [164, 106.4]],
  },
  carts: {
    name: 'Industrial Area cart run',
    mode: 'cart',
    start: [168.5, -112],
    gates: [[140, -130.5], [82, -129], [52, -161], [37, -196], [18, -212]],
  },
}

// Metres that count as being on the start line, and through a gate. Carts
// start side by side from their bays.
export const radius = {
  walk: { start: 6, gate: 4 },
  bike: { start: 8, gate: 5 },
  cart: { start: 14, gate: 7 },
}
