// Two slatted walnut benches facing each other on the right edge of the
// entrance (C45, #078). Sizes are estimated. Coordinates in metres.
const walnut = ['#5f3d28', '#694530'],
  steel = '#43474a'
const length = 1.86,
  depth = 0.5,
  seat = 0.456,
  height = 0.84
const slat = 0.036,
  rail = 0.035,
  // Steel stock, and the thinner boards of the back in front of it.
  bar = 0.04,
  board = 0.025,
  // Feet reach below grade so no gap shows on the sloping apron.
  sink = 0.02,
  plate = 0.012
const places = [
  [59.18, -75.964, 1],
  [65.54, -76.095, -1],
]

// s is the way the sitter faces along X. Offsets u run forward from the
// middle of the seat, so the back is always at negative u.
export function slattedBench(b, ground, x, z, s) {
  const y = ground(x, z),
    yaw = (s * Math.PI) / 2,
    rear = -depth / 2,
    under = y + seat - slat
  b.bench(x, z, y + seat, length, depth, yaw)
  for (let i = 0; i < 4; i++)
    b.box(x + s * (0.201 - i * 0.109), y + seat - slat / 2, z, 0.098, slat, length, walnut[i % 2])
  for (let i = 0; i < 3; i++)
    b.box(
      x + s * (rear + bar + board / 2),
      y + height - 0.045 - i * 0.12,
      z,
      board,
      0.09,
      length,
      walnut[i % 2],
    )
  for (const v of [z - 0.68, z + 0.68]) {
    // The rear leg carries on up behind the back slats.
    for (const [u, top] of [
      [0.205, under - rail],
      [rear + bar / 2, y + height - 0.02],
    ]) {
      const px = x + s * u,
        floor = ground(px, v),
        foot = floor + plate
      b.box(px, (floor - sink + foot) / 2, v, bar, sink + plate, 0.11, steel)
      b.box(px, (foot + top) / 2, v, bar, top - foot, 0.05, steel)
    }
    b.box(x + s * 0.0125, under - rail / 2, v, 0.445, rail, 0.05, steel)
  }
  const back = bar + board
  b.contacts.box(x + s * (rear + back / 2), z, length, back, yaw, under, y + height)
}

export function keckSeats(b, ground) {
  for (const [x, z, s] of places) slattedBench(b, ground, x, z, s)
}
