import {
  housePlates,
  patioPlan,
  wingPoint,
  wallDepth,
  levelHeight,
  galleryWidth,
  eave,
} from './catalinaPlan'
import { catalinaRoof } from './catalinaRoof'

const frame = '#493730',
  metal = '#393537',
  walnut = '#593e32',
  cedar = '#945239'
const stucco = '#e7d2ab',
  soffit = '#bf8959',
  edge = '#523e32'
// The coordinate origin is the left corner as seen from the courtyard.
// u runs along the frontage, v points out into the courtyard.
export function wingFrame(b, { base, catalina: w }) {
  function point(u, y, v) {
    const [x, z] = wingPoint(w, u, v)
    return [x, base + y, z]
  }
  const box = (u, y, v, a, h, d, col) => b.box(...point(u, y, v), a, h, d, col, w.angle)
  function contact(u, y, v, a, h, d) {
    const [x, z] = wingPoint(w, u, v)
    b.contacts?.box(x, z, a, d, w.angle, base + y - h / 2, base + y + h / 2)
  }
  function panel(u, y, v, a, h, color, m = 0.82) {
    const l = u - a / 2,
      r = u + a / 2
    b.quad(point(l, y, v), point(r, y, v), point(r, y + h, v), point(l, y + h, v), color, m)
  }
  return { b, w, point, box, panel, contact }
}

function endWalls({ box, w, contact }) {
  const { length, depth, join, bays } = w
  const v = bays ? wallDepth : -0.26
  const back = -depth + 0.056,
    span = v - back
  const h = bays ? eave - 0.14 : 2.4
  for (const sign of [-1, 1]) {
    const u = sign > 0 ? length : 0
    if (join === sign) {
      // The other half of 1028 steps sideways at a party wall.
      const width = 2.854,
        far = sign > 0 ? v - width / 2 : back + width / 2
      box(u, h / 2 - 0.86, far, 0.122, h + 1.72, width, cedar)
      for (let k = -5; k <= 5; k++)
        box(u + sign * 0.068, h / 2 - 0.22, far + k * 0.252, 0.041, h + 0.44, 0.027, walnut)
      continue
    }
    box(u, h / 2 - 1.3, (v + back) / 2, 0.085, h + 2.6, span + 0.15, cedar)
    for (let t = back + 0.092; t < v - 0.05; t += 0.266)
      box(u + sign * 0.053, h / 2 - 0.22, t, 0.041, h + 0.44, 0.027, walnut)
    for (const wall of [v, back]) box(u, h / 2 - 0.2, wall, 0.13, h + 0.4, 0.173, frame)
    if (!bays) continue
    // The corner columns are separate from the shingle-clad end walls.
    box(u - 0.05 * sign, h / 2 - 0.4, v + 1.43, 0.155, h + 0.8, 0.166, walnut)
    contact(u - 0.05 * sign, h / 2 - 0.4, v + 1.43, 0.155, h + 0.8, 0.166)
  }
}

function windows({ panel, box, w }, x, y, v, a, h, small = false) {
  panel(x, y - 0.078, v + 0.024, a + 0.161, h + 0.155, frame)
  // Use one finish per opening so a blind never changes mid-pane.
  const blind = w.bays && Math.sin(w.address * 11 + x * 61 + y * 17) > 0.56
  panel(x, y, v + 0.047, a, h, blind ? '#242625' : small ? '#232323' : '#262727')
  panel(x, y, v + 0.071, 0.034, h, metal)
  box(x, y - 0.061, v + 0.051, a + 0.19, 0.079, 0.109, '#4c3b34')
  // The lower rail and head stay almost flush with the cream stucco.
  box(x, y + h + 0.052, v + 0.048, a + 0.187, 0.062, 0.102, edge)
}

// Recreation room mail wall. Housing shows the dark surround, three gridded
// mail panels and larger parcel lockers; sizes and counts are estimates.
// Layers are spaced in depth like the windows to avoid flicker.
function mailWall({ b, panel }, x, y, v, a, h) {
  panel(x, y - 0.078, v + 0.024, a + 0.161, h + 0.155, frame)
  const gap = 0.045,
    W = (a - gap * 2) / 3
  for (const k of [-1, 0, 1]) {
    const c = x + k * (W + gap)
    panel(c, y + 1.17, v + 0.047, W, h - 1.17, '#c9c6bc')
    panel(c, y + 1.17, v + 0.071, 0.012, h - 1.17, metal)
    const slots = 7, pitch = (h-1.17)/slots
    for (let j = 1; j < slots; j++)
      panel(c, y+1.17+j*pitch, v+.071, W, .012, metal)
    for (const row of [0, .56]) panel(c, y+row, v+.047, W, .515, '#8f8c85')
    b.fine?.(() => {
      for (let j = 0; j < slots; j++)
        for (const side of [-1,1])
          panel(c+side*.077, y+1.157+(j+.5)*pitch, v+.073, .049, .026, metal)
      for (const row of [0,.56])
        panel(c+W/2-.083, y+row+.25, v+.073, .072, .067, metal)
    })
  }
}

function entrance({ b, box, panel }, x, y, s) {
  const v = wallDepth
  panel(x, y - 0.13, v + 0.028, 1.076, 2.26, edge)
  panel(x, y - 0.09, v + 0.051, 0.92, 2.147, '#eae7dc')
  for (const k of [-1, 1]) box(x + k * 0.486, y + 0.983, v + 0.077, 0.066, 2.19, 0.092, edge)
  box(x, y + 2.096, v + 0.077, 1.043, 0.071, 0.092, edge)
  box(x, y + 1.463, v + 0.069, 0.021, 0.021, 0.02, metal)
  box(x, y - 0.094, v + 0.091, 1.01, 0.051, 0.18, '#91887c')
  box(x + s * 0.353, y + 0.967, v + 0.112, 0.072, 0.094, 0.092, '#816a48')
  box(x + s * 0.353, y + 1.095, v + 0.08, 0.088, 0.096, 0.041, '#8e8053')
  box(x + s * 0.693, y + 1.904, v + 0.147, 0.233, 0.363, 0.173, metal)
  const lamp = b.count
  box(x + s * 0.693, y + 1.905, v + 0.235, 0.161, 0.263, 0.02, '#786757')
  b.uplight?.(lamp, () => 1.46)
  box(x + s * 0.693, y + 1.905, v + 0.251, 0.014, 0.263, 0.015, metal)
}

function rails(f, y) {
  const {
    box,
    panel,
    contact,
    w: { length, bays },
  } = f
  const front = wallDepth + galleryWidth
  const center = (wallDepth + front) / 2
  box(length / 2, y - 0.129, center, length, 0.259, galleryWidth, edge)
  box(length / 2, y - 0.273, center - 0.037, length, 0.032, galleryWidth - 0.12, soffit)
  contact(length / 2, y - 0.141, center, length, 0.286, galleryWidth)
  // A dark reveal at the lip of the timber soffit runs the full length
  // of the gallery, including the shaded bays between downlights.
  box(length / 2, y - 0.283, front - 0.067, length, 0.04, 0.054, walnut)
  // Narrow joints and recessed rectangular downlights under each gallery.
  for (let j = 0; j < bays; j++) {
    const x = ((j + 0.5) * length) / bays
    if (j) box(j * length / bays, y - 0.289, center - 0.037, 0.018, 0.012, galleryWidth - 0.12, walnut)
    box(x, y - 0.301, center, 0.419, 0.04, 0.25, edge)
    box(x, y - 0.326, center, 0.322, 0.013, 0.174, '#fff3cf')
    for (const s of [-1, 1]) box(x + s * 0.094, y - 0.342, center, 0.01, 0.018, 0.177, metal)
  }
}

function apartments(f, o, ground) {
  const { w, box, panel, contact } = f
  const { length, depth, bays } = w
  const mid = length / 2,
    pitch = length / bays,
    v = wallDepth
  const back = 0.06 - depth,
    h = eave - 0.148
  // The public walk is tucked under the roof, with no solid wall on its lip.
  box(mid, h / 2 - 1.5, back, length, h + 3, 0.109, stucco)
  for (let j = 0; j < 3; j++) {
    const floor = j * levelHeight,
      y = floor + 0.113
    const low = j === 0 ? -3 : floor
    const upper = j === 2 ? h : floor + levelHeight
    panel(mid, low, v, length, upper - low, stucco, j === 0 ? 0.91 : 0.83)
    panel(mid, upper - 0.255, v + 0.009, length, 0.256, '#cdb28c', 1.13)
    if (j > 0) rails(f, floor)
    for (let i = 0; i < bays; i++) {
      const a = i * pitch,
        s = i % 2 ? -1 : 1
      const pos = (t) => a + pitch * (s > 0 ? t : 1 - t)
      const central = pitch > 10
      // Level two is continuous even where the ground floor follows the grade.
      const drop = j || !ground ? 0 : ground(...wingPoint(w, pos(0.529), v + 0.14)) - o.base
      entrance(f, pos(0.529), y + drop, s)
      windows(f, pos(0.266), y + 0.699, v, central ? 1.945 : Math.min(1.646, pitch * 0.278), 1.356)
      windows(f, pos(0.791), y + 0.886, v, 0.697, 1.169, true)
      if (central) {
        windows(f, pos(0.089), y + 0.671, v, 1.405, 1.367)
        windows(f, pos(0.919), y + 0.696, v, 1.322, 1.337)
      }
      // Rear faces have sliding windows, with a smaller light near the door bay.
      const rear = back - 0.083
      for (const [t, W] of central
        ? [
            [0.16, 1.85],
            [0.38, 1.1],
            [0.64, 1.08],
            [0.855, 1.79],
          ]
        : [
            [0.29, 1.737],
            [0.741, 0.985],
          ]) {
        const x = pos(t)
        box(x, y + 1.408, rear, W + 0.145, 1.476, 0.085, edge)
        box(x, y + 1.408, rear - 0.056, W, 1.343, 0.047, '#333842')
        box(x, y + 1.408, rear - 0.09, 0.044, 1.364, 0.034, frame)
      }
      if (i === bays - 1 || (w.cat === 100 && i === 1)) {
        // Wide bays have a second window at the end. Use the pier
        // between the door and smaller window there.
        const x = central ? pos(0.669) : (i + 1) * pitch - 0.412
        box(x, y + 1.195, v + 0.092, 0.31, 0.614, 0.174, '#7a281d')
        panel(x, y + 0.967, v + 0.184, 0.19, 0.418, '#3e2d28')
        box(x, y + 1.118, v + 0.208, 0.109, 0.292, 0.099, '#b74430')
        box(x, y + 1.347, v + 0.215, 0.149, 0.076, 0.062, '#f8eedd')
      }
    }
  }
  if (w.cat === 100 || w.cat === 119) {
    const u = housePlates(w)[0]
    box(u, 2.014, v + 0.11, 0.191, 0.31, 0.181, metal)
    box(u, 2.017, v + 0.208, 0.134, 0.239, 0.027, '#908070')
    box(u, 2.017, v + 0.225, 0.012, 0.233, 0.012, metal)
  }
  // Gallery columns and drainpipes follow the bay boundaries.
  for (let i = 1; i < bays; i++) {
    // The 438 bridge meets 450 just beside this post. Keep the passage
    // clear on both storeys and below the connection.
    const x = i * pitch - (w.cat === 104 && i === 2 ? 0.32 : 0)
    // The first two doors at 434 share an uninterrupted covered walk.
    if (w.cat !== 100 || i !== 1) {
      box(x, h / 2 - 0.36, 0.206, 0.123, h + 0.72, 0.144, walnut)
      contact(x, h / 2 - 0.36, 0.206, 0.123, h + 0.72, 0.144)
    }
    if (i % 2 === 0) box(x, h / 2, v + 0.112, 0.067, h, 0.072, '#644c3e')
    if (w.cat === 100 && i === 1) box(pitch * 1.57, h / 2, v + 0.112, 0.084, h, 0.077, '#694f3b')
  }
}

function clubHouse(f) {
  const { w, box, panel } = f
  const { length: L, depth: D } = w
  const v = -0.26,
    mid = L / 2
  box(mid, -0.105, -D + 0.041, L, 4.922, 0.112, walnut)
  panel(mid, -3.004, v, L, 5.357, '#8c4c2d', 0.77)
  for (let u = 0.1; u < L; u += 0.254) panel(u, -0.34, v + 0.014, 0.016, 2.76, '#63321e')
  const { door, y: sill } = patioPlan(w)
  // Dark double doors. Two recessed columns per leaf and a silver
  // latch next to the meeting stile in the Housing terrace photograph.
  panel(door, sill - 0.015, v + 0.045, 1.947, 2.194, frame)
  for (const sign of [-1, 1]) {
    const c = door + 0.461 * sign
    panel(c, sill, v + 0.067, 0.908, 2.115, '#664732')
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const x = c + side * 0.203,
          y = sill + 0.092 + j * 0.396
        panel(x, y, v + 0.081, 0.319, 0.319, '#946447')
        panel(x, y + 0.036, v + 0.092, 0.296, 0.294, '#513421')
        panel(x, y + 0.044, v + 0.099, 0.269, 0.248, '#704933')
      }
    box(c, sill + 0.067, v + 0.126, 0.893, 0.133, 0.025, '#523c2d')
  }
  box(door - 0.105, sill + 0.952, v + 0.146, 0.078, 0.302, 0.042, '#a79e89')
  box(door - 0.126, sill + 0.973, v + 0.188, 0.028, 0.151, 0.066, '#d4cfbc')
  box(door + 0.094, sill + 1.037, v + 0.132, 0.091, 0.217, 0.052, '#413c30')
  // The middle opening holds the mail panels and parcel lockers.
  for (const u of [0.138, 0.346, 0.549]) {
    const opening = u === 0.346 ? mailWall : windows
    opening(f, u * L, sill + 0.057, v, Math.min(2.17, L * 0.18), 2.011)
  }
  for (let k = 0; k < 5; k++) {
    const x = ((k + 0.5) * L) / 5
    box(x, 1.245, -D - 0.018, 1.86, 1.57, 0.109, frame)
    box(x, 1.245, -D - 0.099, 1.682, 1.43, 0.062, '#29262a')
  }
  for (const x of [0.038 * L, 0.49 * L, 0.961 * L]) {
    box(x, 0.836, 0.193, 0.126, 3.09, 0.139, soffit)
    f.contact(x, 0.836, 0.193, 0.126, 3.09, 0.139)
  }
  for (const x of [0.236, 0.739]) {
    box(x * L, 2.285, 0.008, 0.902, 0.061, 0.18, frame)
    box(x * L, 2.251, 0.018, 0.758, 0.045, 0.102, '#fff3cf')
  }
}

export function catalinaBuilding(b, o, ground) {
  const f = wingFrame(b, o)
  endWalls(f)
  catalinaRoof(b, f)
  if (f.w.bays) apartments(f, o, ground)
  else clubHouse(f)
}
