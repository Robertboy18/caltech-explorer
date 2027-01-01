const white = '#f8f6ed',
  wood = '#54382e',
  shaded = '#4a3329',
  glass = '#343838'
const clay = '#b45735',
  tile = '#cb7048',
  paving = '#a56346'

// The mapped west edge. Its wall ends run just into the two wings.
const face = -89.72,
  back = face + 0.3,
  north = -236.66,
  south = -228.53
const middle = (north + south) / 2,
  length = south - north
const arches = [-235.16, -232.59, -230.02],
  radius = 1.04,
  spring = 6.16,
  rise = 0.97
const segments = 10,
  rim = 0.05
// Pavement is at 4.95. The porch floor meets the foot of the old door.
const footing = 4.55,
  pavement = 4.95,
  floor = 5.2

// Slope fitted to the roof returns above the loggia.
const slope = 0.2275,
  pitch = Math.atan(slope),
  eave = -90.02,
  house = -87.16
const roofTop = (x) => 7.32 + slope * (x - face)
const underRoof = (x) => roofTop(x) - 0.06

// Up the north jamb, over the arch and down the south jamb, as [z,y].
function outline(z, inset, base) {
  const r = radius - inset,
    h = rise - inset
  const curve = Array.from({ length: segments + 1 }, (_, j) => {
    const a = (Math.PI * j) / segments
    return [z - r * Math.cos(a), spring + h * Math.sin(a)]
  })
  return [[z - r, base], ...curve, [z + r, base]]
}

const pairs = (path) => path.slice(1).map((end, j) => [path[j], end])

// Four [z,y] corners in order from north to south face west. Reverse
// them on the inner side so the masonry has an outward normal there too.
function sheet(b, x, corners, c, inside = false) {
  const points = corners.map(([z, y]) => [x, y, z])
  b.quad(...(inside ? points.reverse() : points), c)
}

function reveal(b, path, x, X, c) {
  for (const [[z, y], [Z, Y]] of pairs(path)) b.quad([x, y, z], [X, y, z], [X, Y, Z], [x, Y, Z], c)
}

function arcade(b) {
  const edges = [north, ...arches.flatMap((z) => [z - radius, z + radius]), south]
  for (const [x, inside] of [
    [face, false],
    [back, true],
  ]) {
    const top = underRoof(x)
    for (let j = 0; j < edges.length; j += 2)
      sheet(
        b,
        x,
        [
          [edges[j], footing],
          [edges[j + 1], footing],
          [edges[j + 1], top],
          [edges[j], top],
        ],
        white,
        inside,
      )
    for (const z of arches)
      for (const [p, q] of pairs(outline(z, 0, footing).slice(1, -1)))
        sheet(b, x, [p, q, [q[0], top], [p[0], top]], white, inside)
  }
  for (const z of arches) {
    reveal(b, outline(z, 0, footing), face, back, white)
    // The dark frame sits just behind the white face.
    const outer = pairs(outline(z, 0, floor)),
      inner = outline(z, rim, floor)
    pairs(inner).forEach(([p, q], j) =>
      sheet(b, face + 0.05, [p, q, outer[j][1], outer[j][0]], wood),
    )
    reveal(b, inner, face + 0.05, face + 0.17, wood)
    b.box(face + 0.11, spring, z, 0.08, 0.07, 2 * (radius - rim), wood)
  }
}

// Shaded boards stand in front of the old wall and behind its door face.
function recess(b) {
  const x = -87.215,
    z = -236.62,
    Z = -228.59
  sheet(
    b,
    x,
    [
      [north, floor],
      [south, floor],
      [south, underRoof(x)],
      [north, underRoof(x)],
    ],
    shaded,
  )
  b.quad([back, floor, z], [x, floor, z], [x, underRoof(x), z], [back, underRoof(back), z], shaded)
  b.quad([x, floor, Z], [back, floor, Z], [back, underRoof(back), Z], [x, underRoof(x), Z], shaded)
  b.box(
    (face + 0.04 - 87.17) / 2,
    (footing + floor) / 2,
    middle,
    -87.17 - face - 0.04,
    floor - footing,
    length,
    paving,
  )
}

function canopy(b) {
  // Depth is measured square to the slope, down from the tile surface.
  function layer(x, X, depth, z, H, D, c) {
    const u = (x + X) / 2
    b.box(
      u + depth * Math.sin(pitch),
      roofTop(u) - depth * Math.cos(pitch),
      z,
      (X - x) / Math.cos(pitch),
      H,
      D,
      c,
      0,
      pitch,
    )
  }
  // Only the exposed tiles and rafter tails extend past the house outline.
  // Tiles continue a few centimetres past the beam. Keep their underside
  // high enough for a cyclist passing beside the arcade.
  b.contacts?.box(
    eave - 0.018,
    middle,
    0.036,
    length,
    0,
    roofTop(eave - 0.02) - 0.063,
    roofTop(eave) + 0.07,
  )
  const rimX = eave
  b.contacts?.box(
    (rimX + face) / 2,
    middle,
    face - rimX,
    length,
    0,
    roofTop(eave) - 0.124,
    roofTop(face) + 0.07,
  )
  layer(eave, house, 0.035, middle, 0.07, length, clay)
  layer(eave, house, 0.095, middle, 0.05, length, shaded)
  for (let z = north + 0.13; z < south; z += 0.28) layer(eave - 0.02, house, 0, z, 0.12, 0.1, tile)
  for (let j = 0; j < 17; j++) {
    const z = -236.35 + j * 0.47
    layer(eave + 0.05, face + 0.06, 0.16, z, 0.09, 0.09, wood)
    // The exposed rafter ends are shorter and lower than the tile lip.
    const start = eave + 0.05 + 0.115 * Math.sin(pitch)
    b.contacts?.box(
      (start + face) / 2,
      z,
      face - start,
      0.09,
      0,
      roofTop(eave + 0.05) - 0.205 * Math.cos(pitch),
      roofTop(face),
    )
  }
}

// A row of lights on one wing. Shutters are listed by their side.
function windows(b, x, z, a, w, lights, shutters) {
  const sill = pavement + 1.06,
    H = 1.35,
    v = sill + H / 2
  const bar = (u, h, t, W, B, D, c) =>
    b.box(
      x + u * Math.cos(a) + t * Math.sin(a),
      h,
      z - u * Math.sin(a) + t * Math.cos(a),
      W,
      B,
      D,
      c,
      a,
    )
  bar(0, v, 0.02, w, H, 0.08, wood)
  bar(0, v, 0.06, w - 0.14, H - 0.14, 0.05, glass)
  for (let j = 1; j < lights; j++) bar((j / lights - 0.5) * w, v, 0.08, 0.06, H, 0.06, wood)
  bar(0, v, 0.08, w, 0.04, 0.06, wood)
  bar(0, sill - 0.035, 0.05, w + 0.1, 0.07, 0.14, white)
  for (const s of shutters) bar(s * (w / 2 + 0.19), v, 0.02, 0.36, H, 0.1, wood)
}

function gableVent(b) {
  const x = -90.7,
    z = -225.38
  // Four masonry openings laid out in a diamond, with two slots below.
  // The western frame at 261 s resolves the thin angled lips separately.
  for (const [u, y] of [
    [-0.22, 8.84],
    [0, 8.99],
    [0.22, 8.84],
    [0, 8.69],
  ]) {
    const l = z + u - 0.082,
      r = z + u + 0.082
    sheet(
      b,
      x - 0.016,
      [
        [l, y - 0.05],
        [r, y - 0.05],
        [r, y + 0.05],
        [l, y + 0.05],
      ],
      glass,
    )
    b.box(x - 0.019, y + 0.056, z + u, 0.028, 0.028, 0.172, '#b5a998', 0, Math.PI / 4)
  }
  for (const y of [8.21, 8.41]) b.box(x, y, z, 0.06, 0.07, 0.31, glass)
}

// West porch of Tolman-Bacher, from the courtyard views. The arcade is
// scenery on the existing collision edge, so it adds no steps or contacts.
export function tolmanPorch(b) {
  arcade(b)
  recess(b)
  canopy(b)
  for (const x of [-94.2, -91.6]) windows(b, x, -236.64, 0, 1.2, 2, [-1, 1])
  windows(b, -90.7, -226.5, -Math.PI / 2, 1.9, 3, [-1])
  windows(b, -90.7, -224.4, -Math.PI / 2, 1.9, 3, [1])
  gableVent(b)
}
