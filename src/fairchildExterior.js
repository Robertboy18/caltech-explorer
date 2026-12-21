import { facade } from './campus'
import { arch } from './east'
import { libraryOrigin, librarySlab, libraryWindows } from './fairchildPlan'
import { libraryRoof } from './fairchildRoof'
import { libraryWalk } from './libraryWalk'

const { x, z } = libraryOrigin
const pi = Math.PI,
  sides = [-1, 1]
const stone = '#d3bfa4',
  edge = '#e2d2b8',
  reveal = '#a4876c',
  frame = '#373739',
  brass = '#ba9764'
const west = -0.33,
  east = -0.65

// Return a real, recessed sill and a dark frame. Only the inner glazing
// reflects. The small sash bars have no hidden back or side faces.
function light(b, f, u, v, w, h, r, columns, rows = 3) {
  const { pt, box } = f
  const panel = (left, right, bottom, top, offset, color) => {
    const p = (a, y) => pt(u + a, v + y, r + offset)
    b.quad(p(left, bottom), p(right, bottom), p(right, top), p(left, top), color)
  }
  const a = w / 2
  box(u, v + h / 2, r, w + 0.117, h + 0.106, 0.094, reveal)
  box(u, v + h / 2, r + 0.05, w, h, 0.053, frame)
  const glass = ['#38454a', '#344454', '#42525c'][(Math.round(Math.abs(u) * 2 + v) + 1) % 3]
  panel(-a + 0.056, a - 0.056, 0.042, h - 0.052, 0.081, glass)
  for (let i = 1; i < columns; i++) {
    const at = (i * w) / columns - a
    panel(at - 0.023, at + 0.023, 0.009, h - 0.009, 0.098, frame)
  }
  for (let i = 1; i < rows; i++) {
    const at = (i * h) / rows
    panel(-a, a, at - 0.022, at + 0.022, 0.101, frame)
  }
  box(u, v - 0.059, r + 0.116, w + 0.204, 0.12, 0.263, edge)
}

function relief(b, f, u, v, w, r, tint) {
  // Shallow segmental head between the first two window bands.
  const rise = (t) => 0.176 * (1 - t * t)
  const arc = (t, y, d = 0) => f.pt(u + (w * t) / 2, v + y, r + d)
  for (let i = -4; i < 4; i++) {
    const a = i / 4,
      c = (i + 1) / 4
    b.quad(arc(a, rise(a)), arc(c, rise(c)), arc(c, 1.576), arc(a, 1.576), tint)
    b.quad(
      arc(a, rise(a) - 0.043, 0.012),
      arc(c, rise(c) - 0.043, 0.012),
      arc(c, rise(c), 0.012),
      arc(a, rise(a), 0.012),
      frame,
    )
  }
  for (let i = 1; i < 9; i++) {
    const y = 0.147 + i * 0.146
    b.quad(
      arc(-1, y, 0.014),
      arc(1, y, 0.014),
      arc(1, y + 0.021, 0.014),
      arc(-1, y + 0.021, 0.014),
      '#917d68',
    )
  }
}

function bays(b, side, base) {
  const f = facade(b, x + side * 7.673, 0, z, (side * pi) / 2)
  for (const level of [1, 2, 3]) {
    const floor = base + librarySlab[level]
    for (const { z: offset, width, columns, door } of libraryWindows(level, side)) {
      if (door) continue
      const u = -side * offset
      const inner = Math.abs(u) < 4.25
      const projecting = side === -1 && inner && level !== 3
      const r = projecting ? (u === 0 ? 1.08 : 0.549) : 0.029
      const bottom = level === 2 && u === 0 && side < 0 ? 4.421 : floor + 0.79
      const height = level === 3 ? 1.844 : level === 1 ? 2.062 : 2.095
      if (projecting)
        f.box(u, bottom + height / 2, r - 0.272, width + 0.498, height + 0.6, 0.558, stone)
      light(b, f, u, bottom, width, height, r, columns)
      if (level === 1 && !inner)
        relief(b, f, u, bottom + height - 0.186, width + 0.04, r + 0.125, '#b9a68b')
    }
  }
  // The third-floor groups of three pairs share continuous ledges.
  for (const s of sides) {
    f.box(s * 12.96, 7.523, 0.087, 16.635, 0.121, 0.288, edge)
    f.box(s * 12.96, 9.629, 0.101, 16.653, 0.108, 0.238, reveal)
    f.box(s * 12.96, 9.771, 0.106, 16.739, 0.224, 0.286, edge)
  }
  f.box(0, 11.36, 0.057, 42.714, 0.146, 0.197, edge)
}

function lantern(f, u, v, r) {
  f.box(u, v, r, 0.32, 0.652, 0.193, '#514e48')
  f.box(u, v, r + 0.108, 0.278, 0.566, 0.112, '#aed3ce')
  for (let i = -3; i <= 3; i++) f.box(u, v + i * 0.085, r + 0.173, 0.334, 0.033, 0.055, '#454743')
}

function entry(b, side, y) {
  const f = facade(b, x + side * 7.673, y, z, (side * pi) / 2)
  const { box } = f
  const pane = (u, w, low, top) => {
    const at = (x, h) => f.pt(u + (x * w) / 2, h, 0.157)
    // One light state across both door leaves, sidelights and transom.
    b.quad(at(-1, low), at(1, low), at(1, top), at(-1, top), '#27343b', 1, 0.362)
  }
  box(0, 1.76, 0.055, 2.666, 3.526, 0.125, frame)
  for (const s of sides) {
    pane(0.502 * s, 0.916, 0.198, 2.376)
    pane(1.141 * s, 0.213, 0.106, 2.366)
    box(0.499 * s, 0.229, 0.179, 0.967, 0.356, 0.049, '#4b4941')
    box(0.507 * s, 1.011, 0.175, 0.959, 0.065, 0.064, frame)
    box(s * 0.118, 1.109, 0.238, 0.045, 0.421, 0.077, brass)
    for (const a of sides) box(s * 0.118, 1.109 + a * 0.2, 0.202, 0.048, 0.052, 0.121, brass)
  }
  pane(0, 2.492, 2.47, 3.356)
  box(0, 2.446, 0.171, 2.621, 0.131, 0.09, frame)
  for (const s of sides) box(s * 0.977, 2.872, 0.174, 0.073, 0.897, 0.054, frame)
  box(0, 0, 0.178, 2.656, 0.028, 0.232, '#9d9581')
  const reader = side < 0 ? 1.138 : 0.588
  box(1.492, 1.02, reader, 0.149, 0.301, 0.083, '#383736')
  box(1.492, 1.02, reader + 0.049, 0.103, 0.112, 0.026, '#bfbcb4')
  return f
}

function pier(b, f, u, w, d, y, h) {
  f.box(u, h / 2, d / 2, w, h, d, stone)
  f.box(u, h, d / 2, w + 0.103, 0.172, d + 0.055, edge)
  const [X, , Z] = f.pt(u, 0, d / 2)
  b.contacts?.box(X, Z, d, w, 0, y - 0.52, y + h)
}

function westFront(b, approaches) {
  const f = entry(b, -1, west)
  const { box } = f
  const porch = facade(approaches, x - 7.673, west, z, -pi / 2)
  const archway = facade(approaches, 36.665, west, z, -pi / 2)
  const spring = 2.287,
    rise = 1.127,
    radius = 1.296,
    depth = 0.962
  arch(approaches, archway, 0, spring, rise, radius, 4.543, depth, stone, edge)
  // Trace each chord at its lower endpoint. Preserve extra camera
  // clearance near the crown while blocking the haunches at both piers.
  for (let i = 0; i < 12; i++) {
    const t = (pi * i) / 24
    const half = radius * Math.cos(t)
    const offset = radius * Math.cos(((i + 1) * pi) / 24)
    const bottom = west + spring + rise * Math.sin(t)
    for (const s of sides)
      approaches.contacts?.box(
        36.665 + depth / 2,
        z + (s * (half + offset)) / 2,
        depth,
        half - offset,
        0,
        bottom,
        west + 4.543,
      )
  }
  b.contacts?.box(37.19, z, 1.271, 2.748, 0, west + 4.421, west + 7.12)
  b.contacts?.box(37.17, z, 1.33, 4.015, 0, west + 6.964, west + 7.295)
  b.contacts?.box(36.641, z, 0.06, 4.014, 0, west + 7.295, west + 8.173)
  for (const s of sides) {
    pier(b, f, s * 1.624, 0.658, 1.123, west, 7.231)
    pier(b, f, s * 4.192, 0.632, 0.784, west, 7.17)
    box(s * 3.03, 3.524, 0.263, 2.148, 7.062, 0.528, stone)
    b.contacts?.box(37.512, z + s * 3.03, 0.615, 2.148, 0, west, west + 7.27)
    for (let i = 1; i < 11; i++) box(s * 1.624, i * 0.632, 1.132, 0.658, 0.015, 0.022, '#ad967e')
    box(s * 3.016, 7.164, 0.33, 2.116, 0.211, 0.788, edge)
    lantern(f, s * 1.526, 4.414, 1.186)
    lantern(f, s * 1.566, 2.037, 1.186)
    // Low square lighting standards stand clear of the middle stair.
    const u = s * 2.162
    porch.box(u, 0.693, 2.891, 0.636, 1.392, 0.639, stone)
    porch.box(u, 0.108, 2.891, 0.697, 0.216, 0.678, reveal)
    porch.box(u, 1.437, 2.891, 0.758, 0.09, 0.757, edge)
    lantern(porch, u, 1.026, 3.152)
    approaches.contacts?.box(34.916, z + u, 0.692, 0.699, 0, west, west + 1.513)
    for (let j = 0; j < 4; j++) porch.box(u, 0.302 + j * 0.31, 3.218, 0.642, 0.017, 0.021, reveal)
    for (const v of [0.753, 1.481]) box(s * 1.757, v, 1.135, 0.307, 0.232, 0.044, '#665040')
    // Shallow strings either side of the head, then a recessed balcony
    // above the window. No railing across the glazing itself.
    box(s * 1.497, 7.135, 0.753, 1.534, 0.197, 0.886, edge)
  }
  box(0, 7.19, 0.632, 4.015, 0.21, 1.309, edge)
  box(0, 7.07, 0.56, 3.412, 0.211, 1.122, stone)
  box(0, 8.147, 1.166, 4.014, 0.051, 0.06, frame)
  for (let i = -11; i <= 11; i++) box(i * 0.171, 7.71, 1.166, 0.034, 0.867, 0.049, frame)
  box(0, 8.116, 0.03, 3.271, 1.72, 0.124, stone)
  light(b, f, 0, 8.002, 2.116, 1.27, 0.128, 4, 2)
  // Follow the shallow curved coping above the incised title.
  const band = (t, d, h) => f.pt(1.279 * t, 4.895 - 0.249 * t * t + h, d)
  for (let i = -8; i < 8; i++) {
    const u = i / 8,
      v = (i + 1) / 8
    b.quad(
      band(u, 1.205, -0.407),
      band(v, 1.205, -0.407),
      band(v, 1.205, 0),
      band(u, 1.205, 0),
      stone,
    )
    b.quad(
      band(u, 1.242, -0.079),
      band(v, 1.242, -0.079),
      band(v, 1.242, 0.026),
      band(u, 1.242, 0.026),
      edge,
    )
    b.quad(
      band(u, 1.242, 0.026),
      band(v, 1.242, 0.026),
      band(v, 0.813, 0.026),
      band(u, 0.813, 0.026),
      edge,
    )
  }
  // Book return on the west landing, outside the central approach.
  porch.box(2.945, 0.407, 0.905, 0.883, 0.814, 0.479, '#62574d')
  porch.box(2.945, 0.658, 1.155, 0.672, 0.114, 0.043, '#2e302e')
  porch.box(2.945, 0.82, 0.907, 0.945, 0.065, 0.526, edge)
  approaches.contacts?.box(36.902, z + 2.945, 0.522, 0.933, 0, west, west + 0.853)
}

function eastFront(b) {
  const f = entry(b, 1, east)
  for (const side of sides) {
    pier(b, f, side * 1.535, 0.417, 0.584, east, 7.759)
    pier(b, f, side * 4.409, 0.561, 0.584, east, 7.759)
    lantern(f, side * 1.543, 1.996, 0.614)
    for (const y of [3.578, 7.454]) f.box(side * 3.018, y, 0.274, 2.748, 0.209, 0.571, edge)
  }
  f.box(0, 3.62, 0.273, 2.941, 0.224, 0.571, edge)
  f.box(0, 7.705, 0.221, 9.183, 0.985, 0.489, stone)
  b.contacts?.box(53.426, z, 0.571, 2.941, 0, east + 3.508, east + 3.732)
  b.contacts?.box(53.374, z, 0.489, 9.183, 0, east + 7.2125, east + 8.1975)
}

export function fairchild(b, o, ground, approaches = b) {
  b.box(x, 3.305, z, 15.3, 14.802, 42.72, stone)
  libraryRoof(b)
  for (const s of sides) bays(b, s, o.base)
  eastFront(b)
  westFront(b, approaches)
  libraryWalk(approaches, ground, b)
  fairchildSteps(approaches, ground)
}

export function libraryLettering(sign, ground) {
  for (const [dz, w, text] of [
    [3.1, 2.031, 'SHERMAN'],
    [0, 2.57, 'FAIRCHILD'],
    [-3.1, 1.937, 'LIBRARY'],
  ]) {
    const X = 53.628
    sign(
      X,
      z + dz,
      7.039 - ground(X, z + dz),
      w,
      text,
      pi / 2,
      null,
      '#5a4634',
      0.319,
    ).material.alphaTest = 0.24
  }
  for (const [v, w, text, drop] of [
    [4.327, 2.546, 'SHERMAN FAIRCHILD', 0.269],
    [3.951, 1.33, 'LIBRARY', 0.069],
  ]) {
    const X = 36.721
    const mesh = sign(X, z, west + v - ground(X, z), w, text, -pi / 2, null, '#61412d', 0.341)
    const points = mesh.geometry.attributes.position
    for (let i = 0; i < points.count; i++)
      points.setY(i, points.getY(i) - drop * ((2 * points.getX(i)) / w) ** 2)
    mesh.material.alphaTest = 0.23
  }
}

function westApproach(b, ground, s) {
  // Narrow returns run beside the planted walls. The end position and
  // paving widths are estimates. Fit the toe to the existing path grade.
  const lane = 35.98,
    w = 1.8,
    run = 9.15
  const lip = z + s * 4.2,
    end = lip + s * run,
    mid = (lip + end) / 2
  const bottom = ground(lane, end) + 0.015,
    rise = west - bottom
  const h = 0.213,
    angle = Math.atan2(rise, run)
  b.box(
    lane,
    (west + bottom - h) / 2,
    mid,
    Math.hypot(run, rise),
    h,
    w,
    '#b8775a',
    (s * pi) / 2,
    angle,
  )
  b.steps?.add(lane, (west + bottom - h) / 2, mid, run, h, w, stone, (s * pi) / 2, rise / run)
  // Two low hedge rows are clipped to the parapet at different heights.
  for (const [u, height, width] of [
    [34.599, 0.622, 0.93],
    [37.318, 1.374, 0.859],
  ]) {
    const base = Math.min(ground(u, mid), bottom - 0.22)
    const top = west + height - 0.531
    b.box(u, (top + base) / 2, mid, width, top - base, run, stone)
    b.box(u, top, mid, width + 0.07, 0.075, run + 0.016, edge)
    b.box(u, top + 0.232, mid, width - 0.062, 0.435, run - 0.037, '#42572c')
    b.contacts?.box(u, mid, width, run, 0, base, top + 0.51)
    for (let i = 0; i < 19; i++) {
      const v = lip + (s * run * (i + 0.5)) / 19
      b.steps?.shrubs?.push([u, top + 0.02, v, 0.53, width + 0.04])
      b.box(
        u + 0.018 * Math.sin(i * 3),
        top + 0.34,
        v,
        width - 0.052,
        0.19 + 0.045 * Math.sin(i * 13.5),
        0.528,
        ['#476432', '#4d672e', '#425b2e'][i % 3],
      )
    }
  }
}

function fairchildSteps(b, ground) {
  // Four shallow risers meet the terracotta landing on the west.
  b.tread(35.8, west - 0.5, z, 4, 1, 8.4, '#b66750')
  for (let i = 0; i < 4; i++)
    b.tread(32.05 + i * 0.5, west - 0.45 - (3 - i) * 0.15, z, 0.502, 0.9, 8.4, edge)
  for (let i = -8; i <= 8; i++) b.box(35.8, west + 0.003, z + i * 0.48, 4, 0.01, 0.014, '#d5ad93')
  for (let i = 0; i < 8; i++) b.box(33.8 + i * 0.5, west + 0.004, z, 0.013, 0.01, 8.4, '#d5ad93')
  for (const dz of [-4, -1.28, 1.28, 4]) {
    const v = z + dz
    const iron = '#29262b'
    for (const [u, base] of [
      [31.95, west - 0.45],
      [33.95, west],
    ])
      b.cyl(u, base + 0.46, v, 0.032, 1.04, iron)
    b.box(32.95, west + 0.755, v, Math.hypot(2, 0.45), 0.058, 0.059, iron, 0, Math.atan2(0.45, 2))
    b.box(34.135, west + 0.98, v, 0.37, 0.058, 0.059, iron)
    b.box(31.756, west + 0.53, v, 0.395, 0.058, 0.059, iron)
  }
  for (const s of sides) westApproach(b, ground, s)
}
