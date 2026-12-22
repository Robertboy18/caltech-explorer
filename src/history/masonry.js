// The frontispiece of Goodstein & Stone gives the proportions. The warm
// plaster, wood finish and roof tones are estimates from the materials list.
export const plaster = '#ecd8b9',
  trim = '#ffefcf',
  ledge = '#cbb292',
  inset = '#997d60',
  reveal = '#685540',
  dark = '#342d26',
  tile = '#aa5336'
export const sides = [-1, 1]
const { cos, sin, PI } = Math

// Repeat the same trim in the coordinate system of a wall. +d faces outside.
export function facade(b, x, z, yaw = 0) {
  const c = cos(yaw),
    s = sin(yaw)
  const at = (u, y, d = 0) => [x + c * u + s * d, y, z + c * d - s * u]
  const block = (u, y, d, w, h, t, col, roll = 0) => b.box(...at(u, y, d), w, h, t, col, yaw, roll)
  function cornice(u, y, w, d = 0.23) {
    block(u, y - 0.14, 0, w, 0.22, d, ledge)
    block(u, y + 0.02, 0, w + 0.09, 0.13, d + 0.16, trim)
    block(u, y + 0.103, 0, w + 0.14, 0.045, d + 0.22, inset)
  }
  function light(u, y, w, h, cols, rows, style = 'plain') {
    const head = y + h
    const frame = style === 'door' ? reveal : '#81664c'
    const pane = style === 'door' ? '#312a24' : y > 5 ? '#52656a' : y < 0 ? '#343936' : '#405050'
    block(u, y + h / 2, 0.027, w + 0.16, h + 0.12, 0.082, inset)
    block(u, y + h / 2, 0.076, w, h, 0.055, pane)
    block(
      u,
      head - h / rows / 2,
      0.107,
      w - 0.045,
      h / rows - 0.045,
      0.012,
      style === 'door' ? '#594c37' : '#819298',
    )
    block(u, y - 0.07, 0.095, w + 0.36, 0.115, 0.3, trim)
    for (const i of sides)
      block(u + i * (w / 2 + 0.065), y + h / 2, 0.117, 0.116, h + 0.16, 0.183, plaster)
    for (let j = 0; j <= cols; j++) {
      const thick = j === 0 || j === cols || j * 2 === cols
      block(u - w / 2 + (j * w) / cols, y + h / 2, 0.123, thick ? 0.055 : 0.031, h, 0.038, frame)
    }
    for (let j = 0; j <= rows; j++)
      block(u, y + (j * h) / rows, 0.126, w, j === rows - 1 ? 0.079 : 0.041, 0.04, frame)
    if (style === 'rail') {
      for (let j = 0; j < 11; j++)
        block(u - w * 0.5 + (w * j) / 10, y + 0.43, 0.29, 0.036, 0.88, 0.043, dark)
      for (const yy of [y + 0.12, y + 0.82]) block(u, yy, 0.29, w + 0.18, 0.072, 0.091, dark)
      block(u, head + 0.11, 0.118, w + 0.46, 0.19, 0.29, trim)
      block(u, head + 0.1, 0.249, 0.31, 0.37, 0.17, ledge)
      for (const i of sides)
        block(u + i * (w / 2 + 0.16), head - 0.055, 0.117, 0.132, 0.35, 0.22, trim)
    }
  }
  // The intrados and rear faces are visible when looking through the lantern.
  function arch(u, y, r, top, depth, tint = plaster) {
    const point = (i, R, d = 0) => at(u - R * cos((i * PI) / 20), y + R * sin((i * PI) / 20), d)
    for (let i = 0; i < 20; i++) {
      const cap = (j, d) => at(u - r * cos((j * PI) / 20), top, d)
      for (const d of [0, -depth])
        b.quad(point(i, r, d), point(i + 1, r, d), cap(i + 1, d), cap(i, d), tint)
      b.quad(point(i, r), point(i, r, -depth), point(i + 1, r, -depth), point(i + 1, r), ledge)
      b.quad(
        point(i, r, 0.024),
        point(i + 1, r, 0.024),
        point(i + 1, 1.075 * r, 0.024),
        point(i, 1.075 * r, 0.024),
        trim,
      )
    }
  }
  // An inset quatrefoil. A narrow highlight around each opening reads from the lawn.
  function quatrefoil(u, y, r) {
    const pt = (i, k, d) => {
      const a = (PI * i) / 24,
        R = k * r * (0.85 + 0.139 * cos(a * 4))
      return at(u + R * cos(a), y + R * sin(a), d)
    }
    for (let i = 0; i < 48; i++) {
      b.triangle(at(u, y, 0.04), pt(i, 0.71, 0.04), pt(i + 1, 0.71, 0.04), dark)
      for (const [inner, outer, color, d, D] of [
        [0.71, 0.78, inset, 0.04, 0.17],
        [0.78, 1, trim, 0.17, 0.17],
        [1, 1.04, ledge, 0.17, 0],
      ])
        b.quad(pt(i, inner, d), pt(i, outer, D), pt(i + 1, outer, D), pt(i + 1, inner, d), color)
    }
    for (const i of sides) block(u + i * 0.15 * r, y, 0.081, 0.039, r, 0.038, reveal, i * 0.785)
  }
  return { at, block, cornice, light, arch, quatrefoil }
}

// Tangent radius of the octagonal base. Give the dome both meridians
// and courses so that the tiling remains readable in an aerial view.
function cap(b, x, y, z, rise, r, color) {
  const segments = r > 4 ? 64 : 24,
    rows = r > 4 ? 14 : 6
  const p = (i, j) => {
    const a = (2 * PI * i) / segments,
      phi = (j * PI) / (rows * 2)
    const d = r * cos(phi)
    return [x + d * cos(a), y + rise * sin(phi), z + d * sin(a)]
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < rows; j++) {
      b.quad(
        p(i, j),
        p(i + 1, j),
        p(i + 1, j + 1),
        p(i, j + 1),
        color,
        0.87 + 0.021 * ((i * 5 + j * 3) % 11),
      )
      if (r > 4 && i % 2 === 0) b.beam(p(i, j), p(i, j + 1), 0.052, '#cc7951')
    }
  }
}

function lantern(b, x, y, z, r, h) {
  const w = 2 * r
  b.box(x, y, z, w + 0.58, 0.27, w + 0.58, trim)
  b.box(x, y + 0.17, z, w + 0.24, 0.12, w + 0.24, ledge)
  for (let i = 0; i < 4; i++) {
    const angle = (i * PI) / 2
    const f = facade(b, x + r * sin(angle), z + r * cos(angle), angle)
    const span = r * 0.59
    f.arch(0, y + h * 0.675, span, y + h, r * 0.41)
    f.cornice(0, y + h + 0.09, w + 0.25, 0.33)
    for (const s of sides)
      f.block((s * (r + span)) / 2, y + h * 0.5, -(r - span) * 0.5, r - span, h, r - span, plaster)
  }
  b.box(x, y + h + 0.24, z, w + 0.46, 0.16, w + 0.46, plaster)
  cap(b, x, y + h + 0.32, z, r * 0.62, r * 1.01, plaster)
}

export function tower(b) {
  const r = 5.69,
    w = 2 * r * Math.tan(PI / 8)
  // Open tower room, with groups of three arches between massive corner piers.
  for (let side = 0; side < 8; side++) {
    const a = (side * PI) / 4
    const f = facade(b, r * sin(a), r * cos(a), a)
    f.block(0, 13.82, -0.46, w, 4.87, 0.94, plaster)
    b.triangle(f.at(-w / 2, 17.19), f.at(w / 2, 17.19), [0, 17.19, 0], ledge)
    f.cornice(0, 16.04, w + 0.23, 0.53)
    f.block(0, 16.65, -0.31, w, 1.18, 0.73, plaster)
    f.block(0, 17.22, 0.074, w, 0.17, 0.24, trim)
    const d = 1.18,
      radius = 0.451
    for (let j = -1; j <= 1; j++) f.arch(j * d, 18.76, radius, 19.63, 0.54)
    for (const j of [-0.5, 0.5]) f.block(j * d, 18.46, -0.27, d - radius * 2, 2.37, 0.54, plaster)
    const gap = w / 2 - d - radius
    for (const s of sides) {
      f.block((s * (w - gap)) / 2, 18.41, -0.409, gap, 2.46, 0.94, plaster)
      f.block((s * (w - 0.49)) / 2, 18.09, 0.06, 0.43, 3.11, 0.23, trim)
      f.block((s * (w - 0.49)) / 2, 16.61, 0.114, 0.58, 0.31, 0.33, ledge)
    }
    f.cornice(0, 19.72, w + 0.22, 0.52)
    f.cornice(0, 20.05, w + 0.47, 0.79)
  }
  b.cyl(0, 20.205, 0, 6.06, 0.19, inset)
  cap(b, 0, 20.28, 0, 3.41, 6.17, tile)
  lantern(b, 0, 23.52, 0, 0.713, 1.43)
}

export function turret(b, x, z) {
  b.box(x, 6.68, 0, 4.35, 13.33, 2 * z, plaster)
  for (const d of sides) {
    const f = facade(b, x, d * z, d === 1 ? 0 : PI)
    f.cornice(0, 12.89, 4.48, 0.32)
    f.cornice(0, 13.28, 4.64, 0.61)
    if (d === 1) {
      f.light(0, 3.98, 0.81, 1.82, 1, 3)
      f.quatrefoil(0, 9.58, 1.072)
    } else {
      for (const bottom of [-3.19, 0.8, 4.35, 8.36])
        f.light(0, bottom, 1.69, bottom === 8.36 ? 1.84 : 2.39, 3, 3)
    }
    lantern(b, x, 13.51, d * (z - 1.93), 1.47, 2.68)
  }
}
