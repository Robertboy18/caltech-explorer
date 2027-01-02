// The Facilities footprint includes a short return beyond each terminal
// pair. Fit the eight spans between those pairs, not between the end walls.
const first = 204.44,
  pitch = 3.106,
  count = 8,
  last = first + pitch * count
const front = 104.96,
  back = 111.18,
  middle = (front + back) / 2
export { back as cloisterBack }
const depth = 1.144,
  half = (back - front) / 2 - depth
const spring = 2.963,
  rise = 1.68,
  boss = spring + rise
const pier = 0.211,
  span = pitch / 2 - pier
const stone = '#d4c6aa',
  rim = '#e4d9c0',
  plaster = '#f6eedb',
  iron = '#282622'
const ridgeZ = 108.44,
  crest = 8.44,
  slope = 0.25,
  run = 4.17
const west = 203.53,
  east = 230.83,
  center = (west + east) / 2,
  roofWidth = 27.63
export const belowCloisterRoof = (x, z) =>
  Math.abs(x - center) <= roofWidth / 2 && Math.abs(z - ridgeZ) <= run
export const cloisterHeight = (z) => crest - slope * Math.abs(z - ridgeZ)

function crown(u) {
  return u >= 1 ? 0 : spring + rise * Math.sqrt(1 - u * u)
}

export function underVault(x, z, h) {
  const side = Math.abs(z - middle)
  if (x < first - pier || x > last + pier) return side < half && h < crown(side / half)
  const along = Math.abs(x - first - pitch * (Math.floor((x - first) / pitch) + 0.5))
  if (side >= half && along > pitch / 2 - 0.253) return false
  return h < crown(Math.min(side / half, along / span))
}

// Four elliptical patches meet on diagonal creases. A gallery can
// continue the two end curves over the capitals or into a garden arch.
export function crossVault(b, x, sill, z, halfWidth, halfDepth, lift, edge) {
  const slices = 18
  for (let i = 0; i < slices; i++) {
    const a = (i * Math.PI) / slices,
      t = ((i + 1) * Math.PI) / slices
    const l = Math.cos(a),
      r = Math.cos(t)
    const h = sill + lift * Math.sin(a),
      H = sill + lift * Math.sin(t)
    for (const s of [-1, 1]) {
      const u = x + l * halfWidth,
        v = x + r * halfWidth
      const Z = z + s * halfDepth,
        X = x + s * halfWidth
      const A = [u, h, Z],
        B = [v, H, Z]
      const C = [X, h, z + l * halfDepth],
        D = [X, H, z + r * halfDepth]
      b.quad(
        [v, H, z + s * halfDepth * Math.abs(r)],
        [u, h, z + s * halfDepth * Math.abs(l)],
        A,
        B,
        '#e3d3b6',
        0.58,
      )
      b.quad(
        [x + s * halfWidth * Math.abs(r), H, z + halfDepth * r],
        [x + s * halfWidth * Math.abs(l), h, z + halfDepth * l],
        C,
        D,
        '#eee5d1',
        0.92,
      )
      edge?.(s, A, B, C, D, a, t)
    }
  }
}

function vault(b, x, y) {
  crossVault(b, x, y + spring, middle, span, half, rise, (s, A, B, C, D, a, t) => {
    // Bridge the paired capitals, including the wider end returns.
    const axis = x + (s * pitch) / 2
    const outer = axis < first + 0.02 ? west : axis > last - 0.02 ? east : axis
    b.quad(C, D, [outer, D[1], D[2]], [outer, C[1], C[2]], rim)
    const [u, h, z] = A,
      [v, H] = B,
      end = z + s * depth
    b.quad(A, [u, h, end], [v, H, end], B, '#e7d8be')
    b.quad([u, h, end], [v, H, end], [v, y + 4.83, end], [u, y + 4.83, end], plaster)
    const trim = (x, y) => [x, y, end + s * 0.012]
    b.quad(
      trim(u, h),
      trim(v, H),
      trim(v + 0.093 * Math.cos(t), H + 0.093 * Math.sin(t)),
      trim(u + 0.093 * Math.cos(a), h + 0.093 * Math.sin(a)),
      rim,
    )
  })
}

export function capital(b, x, y, z) {
  // Rounded shaft foot, neck rings and the flared carved stone below the impost.
  b.cyl(x, y - 0.383, z, 0.211, 0.068, '#bbab92')
  b.cyl(x, y - 0.331, z, 0.195, 0.036, rim)
  b.cyl(x, y - 0.216, z, 0.219, 0.209, stone)
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    // Fold each acanthus leaf around its rib and curl the tip down.
    const pt = (r, t, h) => [x + r * s + t * c, y + h, z + r * c - t * s]
    const root = pt(0.195, 0, -0.334),
      stem = pt(0.26, 0, -0.216),
      lip = pt(0.317, 0, -0.137)
    for (const sign of [-1, 1]) {
      const lobe = pt(0.203, sign * 0.071, -0.249)
      const wing = pt(0.245, sign * 0.094, -0.147)
      const tip = pt(0.291, sign * 0.036, -0.187)
      b.quad(root, lobe, wing, stem, '#c6b192', 0.65)
      b.quad(stem, wing, pt(0.275, sign * 0.086, -0.099), lip, stone, 0.69)
      b.quad(lip, pt(0.275, sign * 0.086, -0.099), pt(0.309, sign * 0.079, -0.159), tip, rim, 0.85)
      b.quad(stem, lip, tip, pt(0.279, sign * 0.015, -0.21), stone)
    }
  }
  b.box(x, y - 0.068, z, 0.566, 0.108, 0.535, stone)
  b.box(x, y - 0.012, z, 0.571, 0.036, 0.548, rim)
}

function supports(b, x, y, z, ground) {
  const floor = ground(x, z)
  b.box(x, floor - 0.026, z, 0.536, 0.211, depth, stone)
  for (const j of [-1, 1]) {
    const v = z + j * 0.281
    b.cyl(x, floor + 0.104, v, 0.243, 0.052, '#aa987c')
    b.cyl(x, floor + 0.146, v, 0.227, 0.043, stone)
    b.cyl(x, floor + 0.184, v, 0.203, 0.046, rim)
    const neck = y + spring - 0.398
    b.cyl(x, (floor + 0.169 + neck) / 2, v, 0.161, neck - floor - 0.121, '#d5c3a3')
    capital(b, x, y + spring, v)
  }
  b.box(x, y + (4.83 + spring) / 2, z, 2 * pier, 4.83 - spring, depth, plaster)
}

export function pendant(b, x, y, z, drop = 0.662) {
  b.cyl(x, y - 0.019, z, 0.076, 0.041, iron)
  b.cyl(x, y - drop / 2, z, 0.014, drop, iron)
  const center = y - drop - 0.266
  b.contacts?.circle(x, z, 0.179, center - 0.333, center + 0.333)
  b.contacts?.circle(x, z, 0.014, center + 0.333, y)
  b.cyl(x, center, z, 0.148, 0.454, '#fff3d4')
  for (const s of [-1, 1]) {
    b.cyl(x, center + s * 0.24, z, 0.179, 0.047, iron)
    b.cyl(x, center + s * 0.27, z, 0.128, 0.026, '#463825')
    b.cyl(x, center + s * 0.303, z, 0.046, 0.06, iron)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b.box(x + 0.148 * Math.sin(a), center, z + 0.148 * Math.cos(a), 0.018, 0.46, 0.023, iron, a)
  }
}

function bench(b, x, z, ground) {
  const top = ground(x, z) + 0.474,
    timber = '#97552e'
  for (const s of [-1, 1]) {
    b.box(x + s * 0.772, top - 0.147, z - 0.21, 0.069, 0.768, 0.07, timber)
    b.box(x + s * 0.772, top - 0.015, z + 0.195, 0.068, 1.105, 0.077, timber, 0, 0, 0.113)
    b.box(x + s * 0.772, top + 0.213, z, 0.069, 0.061, 0.563, timber)
    b.box(x + s * 0.772, top - 0.073, z, 0.066, 0.092, 0.544, timber)
  }
  for (let k = 0; k < 6; k++)
    b.box(x, top - 0.019, z - 0.213 + k * 0.083, 1.57, 0.039, 0.073, '#b97542')
  for (let k = 0; k < 14; k++)
    b.box(
      x - 0.667 + k * 0.1025,
      top + 0.24,
      z + 0.227,
      0.063,
      0.454,
      0.037,
      '#a3653a',
      0,
      0,
      0.132,
    )
  for (const h of [0.042, 0.484])
    b.box(x, top + h, z + 0.195 + h * 0.118, 1.61, 0.068, 0.061, timber)
  b.bench(x, z, top, 1.611, 0.539, Math.PI)
  b.contacts?.box(x, z + 0.228, 1.611, 0.061, 0, top, top + 0.512)
}

// Bed a round stone below the lowest ground around its foot.
function footing(x, z, radius, ground) {
  const heights = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return ground(x + radius * Math.sin(a), z + radius * Math.cos(a))
  })
  return Math.min(ground(x, z), ...heights) - 0.02
}

function drum(b, x, z, radius, bottom, top, color) {
  b.cyl(x, (bottom + top) / 2, z, radius, top - bottom, color)
}

// A dark inlay with eight paler squares, raised clear of the stone beneath.
function checker(b, x, top, z) {
  const cell = 0.085
  b.box(x, top + 0.001, z, 4 * cell, 0.008, 4 * cell, '#55504a')
  for (let i = 0; i < 4; i++)
    for (let j = i % 2; j < 4; j += 2)
      // Keep the pale sides just inside the dark ones so they never share a plane.
      b.box(x + (i - 1.5) * cell, top + 0.004, z + (j - 1.5) * cell, 0.081, 0.008, 0.081, '#8b8376')
}

function checkerTable(b, x, z, ground) {
  const top = ground(x, z) + 0.78,
    foot = footing(x, z, 0.235, ground)
  drum(b, x, z, 0.235, foot, top - 0.07, stone)
  drum(b, x, z, 0.455, top - 0.08, top, rim)
  b.contacts?.circle(x, z, 0.455, foot, top)
  const inlay = () => checker(b, x, top, z)
  if (b.fine) b.fine(inlay)
  else inlay()
  for (const s of [-1, 1]) {
    const u = x + s * 0.83,
      seat = ground(u, z) + 0.45,
      base = footing(u, z, 0.24, ground)
    drum(b, u, z, 0.24, base, seat, stone)
    const chair = { x: u, z, y: seat, w: 0.48, d: 0.48, yaw: -s * Math.PI / 2 }
    b.steps?.chairs?.push(chair)
    b.contacts?.circle(u, z, 0.24, base, seat, chair)
  }
}

// B23 separates four crowns behind the walk. Rear trunks were already
// indexed before the Olive Walk row. Keep those indices and use the
// later planting pass for the two spreading trees nearest the cloister.
export const cloisterTrees = [[211.5, 127.2, 3, 7.7], [226, 127, 3, 7.7]]

export function plantCloister(trees, shade) {
  const front = [[210.6, 115.7, 3, 8.1, 0, 0, 'olive', 1.12],
    [225.7, 116, 3, 7.8, 0, 0, 'olive', 1.07]]
  trees.push(...front)
  for (const [x, z, , h] of [...cloisterTrees, ...front]) {
    shade(x, z, h * 0.47, '#38271a97', '#38271a38')
    shade(x, z, 1.46, '#3d26169b', '#78482680')
  }
}

export function cloister(b, o, ground, windowBay) {
  const y = o.base
  for (const s of [-1, 1]) {
    const edge = s < 0 ? front : back
    const band = edge - (s * depth) / 2
    const top = cloisterHeight(edge)
    b.box(217.18, y + (top + 4.83) / 2, edge - s * 0.29, 27.3, top - 4.83, 0.58, plaster)
    b.box(217.18, y + 5.67, edge, 27.3, 0.104, 0.202, rim)
    for (const [a, c] of [
      [203.53, first - pier],
      [last + pier, 230.83],
    ])
      b.box((a + c) / 2, y + 1.95, band, c - a, 5.76, depth, plaster)
    for (let i = 0; i <= count; i++) {
      const x = first + pitch * i
      supports(b, x, y, band, ground)
      if (i % 2 === 0 && i < count) windowBay(b, x + pitch / 2, y + 6.495, edge, s, 1.34)
    }
  }
  const start = b.count
  for (let i = 0; i < count; i++) {
    const x = first + pitch * (i + 0.5)
    vault(b, x, y)
    if (i % 2 === 1) pendant(b, x, y + boss, middle)
  }
  b.uplight(start, (x, h, z) => {
    const dx = (x - first) / pitch - 1.5
    const d = (dx - 2 * Math.round(dx / 2)) * pitch
    return 0.015 + 0.395 / (1 + 0.6 * d * d + 0.49 * (z - middle) ** 2)
  })
  // Ridge and eave positions from the two slopes in B23.
  for (const s of [-1, 1]) {
    b.box(
      center,
      y + crest - (run * slope) / 2 - 0.07,
      ridgeZ + (s * run) / 2,
      roofWidth,
      0.154,
      Math.hypot(run, run * slope),
      '#a75b37',
      0,
      0,
      s * Math.atan(slope),
    )
  }
  b.box(217.18, y + crest + 0.023, ridgeZ, 27.69, 0.134, 0.237, '#a85a37')
  for (const x of [west, east]) {
    const point = (z) => [x, y + cloisterHeight(z), z]
    b.quad(point(ridgeZ - run), point(ridgeZ + run), point(ridgeZ), point(ridgeZ), '#ddc8a7')
    // Close the space between the return vault and the underside of the gable.
    const low = cloisterHeight(ridgeZ - run)
    b.box(x, y + (low + boss) / 2, middle, 0.115, low - boss + 0.03, back - front, plaster)
  }
  bench(b, first + pitch + 0.145, middle + 1.643, ground)
  checkerTable(b, first + pitch * 4.5, 110.86, ground)
}
