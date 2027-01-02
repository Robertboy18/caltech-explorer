// Six precast seats south of the Chen through-passage, in two staggered
// groups of three. Positions and sizes are estimated. Coordinates in metres.
const pale = '#ddd9cf'
const east = -163.65,
  pitch = 1.47,
  rows = [-269.68, -268.12]
const width = 0.49,
  length = 2.35,
  seat = 0.4,
  // The slab reaches below grade so no gap shows under it.
  sink = 0.03

export function chenBenches(b, ground) {
  for (let i = 0; i < 6; i++) {
    const x = east - pitch * i,
      z = rows[i % 2],
      y = ground(x, z),
      top = y + seat
    b.box(x, (y - sink + top) / 2, z, width, seat + sink, length, pale)
    // The seat and walk obstruction share a single contact.
    b.bench(x, z, top, length, width, Math.PI / 2)
  }
}
