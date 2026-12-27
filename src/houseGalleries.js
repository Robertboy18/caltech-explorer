// The covered side walks run under a lean-to roof. Its upper neighbour is
// set farther back. A flying camera can pass through the air between them.
const west = { l: 178.13, r: 194.75, wall: 108.35, roof: 2.14 }
const east = { l: 239.37, r: 256.18, wall: 108.42, roof: 2.05 }
const railZ = 105.58,
  eave = 104.92,
  over = 107.28,
  slope = 0.245
const top = (z) => 5.72 + (z - 107.81) * slope
const lower = (g, z) => g.roof + (z - 107) * slope
const plaster = '#f6eedb',
  limestone = '#dfceb0',
  wood = '#553e30',
  tile = '#a6512e'
export function galleryAt(code, x) {
  const g = code === '057' ? west : code === '059' ? east : null
  return g && x >= g.l && x <= g.r ? g : null
}
export function galleryReturn(g, x, z) {
  return z >= eave && z <= 111.12 && (x - g.l <= 0.088 || g.r - x <= 0.088)
}
export function galleryTop(g, z) {
  if (z >= over && z <= g.wall) return top(z)
  if (z >= eave && z < over) return lower(g, z)
}
export function galleryClear(g, z, y) {
  return (
    z < g.wall &&
    (y < lower(g, z) - 0.302 || (y >= lower(g, z) + 0.45 && (z < over || y < top(z) - 0.159)))
  )
}
export function galleryEdge(p, code) {
  // Keep the original triangulation behind the two setback roof planes.
  // The west end of 059 is the adjoining lower, vaulted passage.
  const ring = code === '057' ? p : p.slice(2, 19)
  const i = code === '057' ? 12 : 13
  return ring.map(([x, z], j) => {
    if (code === '059' && (j === 10 || j === 11)) return [264.41, z]
    return [x, j === i || j === i + 1 ? 110.92 : z]
  })
}

export function porticoPost(x, z, pad, height = 0) {
  if (z < 104 || z > 106.8 || x < 177 || x > 257) return false
  const { l, r } = x < 216 ? west : east
  if (x < l - pad || x > r + pad) return false
  const distance = Math.abs(z - railZ)
  if (height < 0.735 && distance < pad + 0.252) return true
  const pitch = (r - l) / 5
  const i = Math.round((x - l) / pitch)
  return distance < pad + 0.196 && Math.abs(x - l - i * pitch) < pad + 0.196
}

function support(b, x, foot, head) {
  const z = railZ
  b.box(x, foot + 0.04, z, 0.389, 0.082, 0.39, limestone)
  b.cyl(x, foot + 0.102, z, 0.192, 0.066, '#caba9d')
  b.cyl(x, foot + 0.152, z, 0.171, 0.04, limestone)
  b.cyl(x, (foot + head - 0.103) / 2, z, 0.14, head - foot - 0.423, limestone)
  b.cyl(x, head - 0.268, z, 0.17, 0.04, '#beab8b')
  b.cyl(x, head - 0.157, z, 0.168, 0.204, limestone)
  // The caps and feet have a flared relief, picked out by the sun.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const pt = (h, r, w) => [
      x + r * Math.sin(a) + w * Math.cos(a),
      h,
      z + r * Math.cos(a) - w * Math.sin(a),
    ]
    for (const s of [-1, 1]) {
      b.quad(
        pt(head - 0.253, 0.156, 0),
        pt(head - 0.18, 0.162, 0.058 * s),
        pt(head - 0.064, 0.218, 0.076 * s),
        pt(head - 0.084, 0.244, 0),
        limestone,
        0.62,
      )
      b.quad(
        pt(foot + 0.061, 0.194, 0),
        pt(foot + 0.072, 0.192, 0.073 * s),
        pt(foot + 0.181, 0.148, 0.052 * s),
        pt(foot + 0.219, 0.145, 0),
        limestone,
        0.78,
      )
    }
  }
  b.box(x, head - 0.043, z, 0.449, 0.091, 0.453, limestone)
}

export function wallLight(b, x, y, z, angle = 0) {
  const iron = '#302a25',
    sx = Math.sin(angle),
    cz = Math.cos(angle)
  const part = (u, h, v, w, H, d, c, a = 0) =>
    b.box(x + u * cz + v * sx, y + h, z - u * sx + v * cz, w, H, d, c, angle, a)
  part(0, 0, 0.016, 0.129, 0.539, 0.042, iron)
  part(0, 0, 0.126, 0.194, 0.228, 0.132, '#fff3d4')
  for (const s of [-1, 1]) {
    part(0, s * 0.138, 0.125, 0.266, 0.035, 0.198, iron)
    part(s * 0.113, 0, 0.191, 0.022, 0.251, 0.022, iron)
    part(s * 0.052, 0.197, 0.115, 0.167, 0.024, 0.18, iron, -s * 0.66)
  }
  part(0, 0.267, 0.115, 0.031, 0.099, 0.049, iron)
}

function galleryWall(b, g, y, windowBay) {
  const { l, r, wall } = g
  const bottom = -1.079, top = 7.327, depth = 0.252
  const fill = (a, c, low, high, color = plaster, inset = 0) =>
    b.box((a + c) / 2, y + (low + high) / 2, wall + (depth + inset) / 2,
      c - a, high - low, depth - inset, color)
  const baseTrim = (a, c) =>
    b.box((a + c) / 2, y + 0.024, wall - 0.024, c - a, 0.353, 0.058, '#947a62')
  if (g === west) {
    fill(l, r, bottom, top)
    baseTrim(l, r)
    for (let i = 0; i < 5; i++)
      windowBay(b, l + (i + 0.5) * (r - l) / 5, y + 1.963, wall, -1, 1.166)
    for (const x of [l + 3.342, r - 3.342]) wallLight(b, x, y + 1.716, wall - 0.038, Math.PI)
    return
  }

  // Walking Through Caltech, 15:52–16:06. East of the Ricketts vestibule
  // a closed iron screen precedes four high, six-pane casements. Spacing
  // and reveal depths are estimates within the existing wall.
  const head = 2.78, sill = 1.53, center = (sill + head) / 2
  const gate = l + 0.29, width = 2.08, iron = '#272528'
  fill(l, r, head, top)
  fill(l, gate, bottom, head)
  baseTrim(l, gate)
  baseTrim(gate + width, r)
  fill(gate, gate + width, bottom, head, '#493e36', 0.19)
  for (let i = 0; i <= 14; i++)
    b.box(gate + i * width / 14, y + head / 2, wall + 0.132, 0.028, head, 0.036, iron)
  for (const h of [0.08, 0.59, 0.92, 1.26, 2.52])
    b.box(gate + width / 2, y + h, wall + 0.099, width, h === 0.92 ? 0.21 : 0.036, 0.045, iron)

  const green = '#294839', first = l + 4.57, spacing = 2.75
  let edge = gate + width
  fill(edge, r, bottom, sill)
  for (let i = 0; i < 4; i++) {
    const x = first + i * spacing
    fill(edge, x - 0.45, sill, head)
    fill(x - 0.45, x + 0.45, sill, head, green, 0.156)
    b.box(x, y + center, wall + 0.147, 0.81, 1.16, 0.032, '#374955')
    b.box(x, y + center, wall + 0.115, 0.058, 1.18, 0.042, green)
    for (const s of [-1, 1])
      b.box(x, y + center + s * 1.16 / 6, wall + 0.122, 0.82, 0.019, 0.025, green)
    edge = x + 0.45
  }
  fill(edge, r, sill, head)
  for (const x of [l + 3.36, first + 1.5 * spacing, r - 2.3]) wallLight(b, x, y + 1.94, wall, Math.PI)
}

export function sideGallery(b, o, g, windowBay) {
  const { l, r, wall } = g,
    mid = (l + r) / 2,
    len = r - l,
    y = o.base
  const foot = y + 0.671,
    beam = lower(g, railZ) - 0.322
  const pitch = len / 5
  b.box(mid, y + 0.108, railZ, len, 1.023, 0.45, plaster)
  b.box(mid, y + 0.642, railZ, len, 0.059, 0.505, '#b7785d')
  b.box(mid, y - 0.104, railZ + 0.234, len, 0.62, 0.04, wood)
  for (let i = 0; i <= 5; i++) support(b, l + i * pitch, foot, beam)
  b.box(mid, beam + 0.085, railZ, len, 0.174, 0.234, wood)
  const run = wall - eave + 0.047,
    center = eave + run / 2
  const length = Math.hypot(run, slope * run)
  const theta = -Math.atan(slope)
  const roof = lower(g, center)
  b.box(mid, roof - 0.049, center, len + 0.019, 0.098, length, tile, 0, 0, theta)
  b.box(mid, roof - 0.122, center, len + 0.022, 0.054, length, wood, 0, 0, theta)
  for (let i = 0; i < 29; i++) {
    const x = l + ((i + 0.5) * len) / 29
    b.box(x, roof - 0.221, center, 0.116, 0.162, length, '#503928', 0, 0, theta)
    b.box(x, lower(g, eave) - 0.233, eave + 0.053, 0.148, 0.132, 0.147, wood)
  }
  b.box(mid, lower(g, eave) - 0.099, eave, len, 0.198, 0.094, '#603e29')
  galleryWall(b, g, y, windowBay)
  // The upper windows are set back behind the lower eaves.
  b.box(mid, y + 3.827, wall - 0.048, len, 0.071, 0.103, limestone)
  for (let i = 0; i < 5; i++) {
    const x = l + (i + 0.5) * pitch
    windowBay(b, x, y + 5.739, wall, -1, 1.371)
  }
  for (const dir of [-1, 1]) {
    const X = mid + dir * (len / 2 - 0.044)
    // End of the residential storey rises above the low, timber ceiling.
    b.box(X, y + 5.929, (eave + 111.12) / 2, 0.088, 4.032, 111.12 - eave, plaster)
  }
  const stop = 111.39,
    high = (stop + over) / 2
  b.box(
    mid,
    top(high) - 0.064,
    high,
    len + 0.048,
    0.136,
    (stop - over) * Math.hypot(1, slope),
    tile,
    0,
    0,
    theta,
  )
  b.box(mid, top(over) - 0.101, over, len + 0.047, 0.168, 0.138, limestone)
  b.box(mid, top(over) - 0.218, over + 0.423, len, 0.082, 0.963, '#5a4533')
}
