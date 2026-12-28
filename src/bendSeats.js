// The three slatted benches at the Olive Walk bend (B47, B48). A seat faces
// (sin yaw, cos yaw), as in benchReach.js, so its back is at local -z.
const seats = [
  { x: 277, z: 75.25, yaw: Math.PI },
  { x: 275.25, z: 70.01, yaw: Math.PI / 2 },
  { x: 269.35, z: 84.5, yaw: -Math.PI / 2 },
]
const timber = '#76502f',
  stone = '#c9c3b4'
const width = 1.8,
  depth = 0.575,
  seatHeight = 0.46,
  backHeight = 0.82,
  plank = { d: 0.11, h: 0.05, gap: 0.012 },
  slat = { d: 0.04, h: 0.09 },
  post = { w: 0.08, d: 0.05 },
  support = { w: 0.14, d: 0.55 },
  ends = [-0.75, 0.75],
  sink = 0.03

function seatBuilder(b, ground, { x, z, yaw }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    top = ground(x, z) + seatHeight,
    under = top - plank.h,
    backTop = top - seatHeight + backHeight,
    rear = -depth / 2
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]
  const box = (lx, lz, w, d, lo, hi, color) => {
    const [wx, wz] = at(lx, lz)
    b.box(wx, (lo + hi) / 2, wz, w, hi - lo, d, color, yaw)
  }

  // Stone ends, each footed below the lowest grade under it.
  const supportZ = rear + support.d / 2
  for (const end of ends) {
    const corners = [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => at(end + (i * support.w) / 2, supportZ + (j * support.d) / 2)),
    )
    const foot = Math.min(...corners.map(([wx, wz]) => ground(wx, wz))) - sink
    box(end, supportZ, support.w, support.d, foot, under, stone)
    box(end, rear + post.d / 2, post.w, post.d, under, backTop, timber)
  }

  // Four planks, flush with the front edge.
  for (let i = 0; i < 4; i++) {
    const lz = depth / 2 - plank.d / 2 - i * (plank.d + plank.gap)
    box(0, lz, width, plank.d, under, top, timber)
  }

  // Two back slats on the front face of the posts.
  const slatZ = rear + post.d + slat.d / 2
  for (const hi of [backTop, backTop - 0.15]) box(0, slatZ, width, slat.d, hi - slat.h, hi, timber)

  b.bench(x, z, top, width, depth, yaw)
  const back = post.d + slat.d
  b.contacts.box(...at(0, rear + back / 2), width, back, yaw, top, backTop)
}

export function bendSeats(b, ground) {
  for (const seat of seats) seatBuilder(b, ground, seat)
}
