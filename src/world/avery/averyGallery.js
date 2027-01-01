// Avery's upper back wall follows Housing's photo of
// March 17, 2022. Dimensions and tints are estimates from that view.
const pi = Math.PI
const ivory = '#eee6d3',
  white = '#f8f6f0',
  ink = '#26282a'

// Neighboring pieces share edges but never overlap in the same plane.
// Heights are in metres. Depths are measured from the end wall.
export function averyGallery({ box, drum, w, d, h }) {
  const half = 1.6,
    base = 4.08,
    top = h - 0.1
  // The hearth has faces at 0.3, so the recess sits 1 cm in front of them.
  const recess = 0.31,
    face = 0.48
  const span = (x0, x1, y0, y1, z0, z1, tint) =>
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 - d, x1 - x0, y1 - y0, z1 - z0, tint)
  const pair = (x0, x1, ...rest) => {
    span(-x1, -x0, ...rest)
    span(x0, x1, ...rest)
  }
  pair(half, w, 3.58, h, 0, 0.03, ivory)
  // The breast starts just inside the top of the hearth at 4.1.
  span(-half, half, base, top, 0, recess, ivory)
  pair(0.86, half, base, top, recess, face, ivory)
  span(-0.86, 0.86, base, 4.46, recess, face, ivory)
  span(-0.86, 0.86, 6.2, top, recess, face, ivory)
  pair(1.1, 1.28, base, top, face, 0.56, white)
  span(-1.7, 1.7, h - 0.16, h, 0.03, 0.62, ivory)

  span(-0.62, 0.62, 5.02, 5.88, recess, 0.39, '#1b1d20')
  span(-0.59, 0.59, 5.05, 5.85, 0.39, 0.394, '#0c0f12')

  drum(0, 6.36, face + 0.055 - d, 0.11, 2, 0.11, white, 'matte', 0, 0, pi / 2)
  pair(1, 1.03, 6.295, 6.425, face, 0.6, white)
  span(-0.96, 0.96, 6.285, 6.305, 0.52, 0.55, '#dddbd4')
  clock({ box, drum }, 4.78, recess - d)
}

function clock({ box, drum }, y, z) {
  const disc = (size, z0, z1, tint) =>
    drum(0, y, z + (z0 + z1) / 2, size, z1 - z0, size, tint, 'matte', 0, pi / 2)
  // Clockwise from twelve, as seen from the dining room.
  const hand = (turn, r, width, length, depth) => {
    const a = turn * 2 * pi
    box(
      r * Math.sin(a),
      y + r * Math.cos(a),
      z + depth,
      width,
      length,
      0.004,
      ink,
      'matte',
      0,
      0,
      -a,
    )
  }
  disc(0.36, 0, 0.04, '#e6e4de')
  disc(0.325, 0.04, 0.046, white)
  for (let i = 0; i < 12; i++)
    hand(i / 12, 0.14, i % 3 ? 0.007 : 0.012, i % 3 ? 0.018 : 0.03, 0.048)
  const hours = 10,
    minutes = 8
  hand((hours + minutes / 60) / 12, 0.028, 0.014, 0.086, 0.054)
  hand(minutes / 60, 0.05, 0.009, 0.13, 0.06)
  disc(0.022, 0.046, 0.066, ink)
}

// The stone sizes are estimates. Fit the fireplace to the west wall as one assembly.
const averyStone = [
  '#57584a',
  '#4c4e43',
  '#63625a',
  '#55544f',
  '#6a6152',
  '#5a5046',
  '#70695c',
  '#484640',
]
const averyGrout = '#aaa494'

// A fixed hash keeps the stones independent of the room's random sequence.
function scatter(i, j, n = 0) {
  const v = Math.sin(i * 12.9898 + j * 78.233 + n * 37.719) * 43758.5453
  return v - Math.floor(v)
}
const pick = (tints, i, j) => tints[Math.floor(scatter(i, j) * tints.length)]

// Depths are measured from the end wall. The breast sits behind the front
// of the original footprint so the raised hearth projects as a ledge.
export function averyHearth(k) {
  const { box, d } = k
  const spring = 0.39,
    face = 0.93,
    half = 2.18,
    top = 4.1
  const plaster = '#ede4d6',
    soot = '#241d19'
  const span = (x0, x1, y0, y1, z0, z1, tint) =>
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 - d, x1 - x0, y1 - y0, z1 - z0, tint)
  const pair = (x0, x1, ...rest) => {
    span(-x1, -x0, ...rest)
    span(x0, x1, ...rest)
  }
  // The photograph shows a continuous pale surface around the
  // arch. The only screen is recessed above the clock.
  span(-half, half, 0, top, -0.01, 0.3, plaster)
  pair(1.04, half, 0, top, 0.3, face, plaster)
  span(-1.04, 1.04, spring + 1.04, top, 0.3, face, plaster)
  // The arch courses hide these steps between the round head and the breast.
  for (let i = 0; i < 4; i++) {
    const x = i * 0.26
    pair(
      x,
      x + 0.26,
      spring + Math.sqrt(1.04 ** 2 - (x + 0.13) ** 2),
      spring + 1.04,
      0.3,
      face,
      plaster,
    )
  }
  span(-1.04, 1.04, 0.3, spring + 1.04, 0.3, 0.34, soot)
  span(-1.04, 1.04, 0.3, 0.312, 0.34, face, '#2e2823')
  // Alternate stones stand 5 mm proud so their overlapping faces never flicker.
  for (const [inner, outer, count, back, front, tints] of [
    [0.82, 1.04, 13, 0.28, 0.96, ['#3f3733', '#38312d', '#453c36']],
    [1.04, 1.53, 17, 0.88, 1.02, ['#d2b399', '#c7ab97', '#ceb29d']],
  ]) {
    const r = (inner + outer) / 2
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) * pi) / count
      const proud = front + (i % 2) * 0.005
      box(
        r * Math.cos(a),
        spring + r * Math.sin(a),
        (back + proud) / 2 - d,
        2 * outer * Math.tan(pi / 2 / count),
        outer - inner,
        proud - back,
        pick(tints, i, count),
        'matte',
        0,
        0,
        a - pi / 2,
      )
    }
    pair(inner, outer, 0.32, spring, back, front + 0.005, pick(tints, 0, count + 1))
  }
  span(-2.16, 2.16, 0, 0.3, 0.3, 1.31, averyGrout)
  pair(2.16, half, 0.012, 0.288, 0.94, 1.31, averyStone[4])
  for (let i = 0; i < 9; i++) {
    const x0 = -half + (i * 2 * half) / 9 + 0.008,
      x1 = -half + ((i + 1) * 2 * half) / 9 - 0.008
    span(x0, x1, 0.3, 0.32, 0.94, 1.329, pick(averyStone, i, 51))
    span(x0, x1, 0.012, 0.288, 1.31, 1.329, pick(averyStone, i, 52))
  }
  box(0, 4.07, -d + 0.934, 4.31, 0.091, 0.14, '#ceb99e')
  k.solid(0, -d + 0.664, 4.36, 1.33)
}
