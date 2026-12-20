import * as T from 'three'
import { painted } from './roomKit'

// At the first landing the public study stops. The returning flights,
// apertures and shaft above it are scenery viewed from the ground floor.
// Estimate the run from the section and the gap under the open grate.
// The concrete landing ends one riser below its first steel tread.
const stepStart = -9.02,
  going = 0.293,
  rise = 0.167,
  steps = 13
export const landingStart = stepStart - steps * going
const backWall = -13.98
export function stairRise(x, z) {
  if (x < 1.67 || x > 3.69) return 0
  return Math.min(steps, Math.max(0, (stepStart - z) / going + 0.42)) * rise
}
export function landingClear(x, z) {
  // The middle folds project in front of the handrail at shoulder height.
  if (z > -8.036) return true
  if (x < -1.17 && z > -8.32) return true
  return x >= 2.06 && x <= 3.26 && z > backWall + 0.32
}

// A box cannot describe the flared reveals around the open stair. Use
// planar folds with separate face normals. Tone the vertices tucked into
// corners to keep the planes distinct in diffuse light.
function plaster(kit) {
  const positions = [],
    colors = []
  function panel(a, b, c, d) {
    const tint = new T.Color('#f1efe9')
    function put([x, y, z, k = 1]) {
      positions.push(x, y, z)
      const t = k * (y <= 0 ? 0.74 : 1)
      colors.push(tint.r * t, tint.g * t, tint.b * t)
    }
    put(a)
    put(b)
    put(c)
    if (d) {
      put(c)
      put(d)
      put(a)
    }
  }
  function sheet(a, b, c, d, thickness) {
    const upper = [a, b, c, d],
      lower = upper.map(([x, y, z]) => [x, y - thickness, z, 0.59])
    panel(...upper)
    panel(...lower)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      panel(upper[i], upper[j], lower[j], lower[i])
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const mesh = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    )
    mesh.name = 'Cahill stair reveals'
    kit.assembly.add(mesh)
  }
  return { panel, sheet, finish }
}
// The slot over the lobby looks through a splayed reveal to the level
// above. Estimate the opening by counting mesh ceiling bays in the photo.
export const slot = { left: -1.64, right: 2.11, rear: -3.32, front: -0.82 }

function aperture(kit, panel) {
  const { left, right, front, rear } = slot,
    y = 3.613
  const a = [left, y, front],
    b = [right, y, front],
    c = [right, y, rear],
    d = [left, y, rear]
  const A = [-0.493, 6.952, -4.835, 0.91],
    B = [0.781, 6.952, -4.835, 0.91]
  const C = [0.871, 5.241, -4.835],
    D = [-0.587, 5.241, -4.835]
  panel(a, A, B, b)
  panel(b, B, C, c)
  panel(c, C, D, d)
  panel(d, D, A, a)
  const { box, drum } = kit
  box(0.143, 6.09, -4.87, 1.575, 1.865, 0.038, '#d5e6ef', 'light')
  for (const h of [5.365, 6.77, 6.869]) box(0.14, h, -4.819, 1.64, 0.028, 0.024, '#a4babd', 'metal')
  for (const z of [front, rear]) box(0.235, y, z, right - left + 0.03, 0.058, 0.052, '#d8d9d8')
  for (const x of [left, right])
    box(x, y, (front + rear) / 2, 0.048, 0.058, front - rear, '#d8d9d8')
  drum(0.126, 5.054, -2.554, 0.095, 0.02, 0.095, '#acb5b6', 'metal', 0, Math.atan2(3.339, 4.015))
}

// One open steel grille per tread. The perforations can be much finer
// than the former 320 bars without drawing a box around every strip.
// Keep the steel nosings, risers and stringers solid from the side.
function grating(kit, x, z, yaw) {
  const map = painted(512, 96, (c, width, height) => {
    for (let i = 0; i < width; i += 8) {
      const edge = Math.pow(Math.abs(i / (width / 2) - 1), 3)
      const spill = 0.25 + 0.75 * edge
      c.fillStyle = `rgb(${102 + 127 * spill},${92 + 72 * spill},${83 + 26 * spill})`
      c.fillRect(i, 0, 3, height)
      c.fillStyle = '#ffdba091'
      c.fillRect(i, 0, 1, height)
    }
    for (let j = 0; j < height; j += 12) {
      c.fillStyle = '#514643'
      c.fillRect(0, j, width, 3)
      c.fillStyle = '#d7a670'
      c.fillRect(0, j + 3, width, 1)
    }
  })
  const grill = new T.InstancedMesh(
    new T.PlaneGeometry(1.58, 0.245).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, alphaTest: 0.29, side: T.DoubleSide }),
    16,
  )
  grill.name = 'Cahill return grating'
  grill.position.set(x, 0, z)
  grill.rotation.y = yaw
  kit.assembly.add(grill)
  const matrix = new T.Matrix4()
  return (i, y, v) => grill.setMatrixAt(i, matrix.makeTranslation(0, y, v + 0.143))
}

export function cahillStair(kit) {
  const { box, drum, contact } = kit
  const metal = '#97958b',
    steel = '#525456',
    grey = '#777670',
    plasterWhite = '#f1efe9'
  const { panel, sheet, finish } = plaster(kit)
  aperture(kit, panel)
  // Thin steel rods and the recessed strip under the top handrail.
  function rod([x, y, z], [X, Y, Z], r = 0.034, color = metal, finish = 'metal') {
    const angle = Math.atan2(X - x, Z - z),
      slope = Math.atan2(Y - y, Math.hypot(X - x, Z - z))
    drum(
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      Math.hypot(X - x, Y - y, Z - z) + 0.009,
      r,
      color,
      finish,
      angle,
      Math.PI / 2 - slope,
    )
  }
  function hand(points, led = false) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      rod(a, b, 0.044)
      if (led)
        rod([a[0], a[1] - 0.026, a[2]], [b[0], b[1] - 0.026, b[2]], 0.024, '#fff4d9', 'light')
    }
  }
  const last = landingStart,
    top = steps * rise
  for (let i = 0; i < steps; i++) {
    const z = stepStart - (i + 0.5) * going,
      h = (i + 1) * rise
    box(2.66, h / 2, z, 2.04, h, going, grey)
    box(2.66, h - 0.023, z, 2.047, 0.046, going + 0.012, '#928f88')
    box(2.66, h + 0.002, z + 0.093, 1.94, 0.003, 0.046, '#323539')
    box(2.66, h - 0.063, z + going / 2, 2.04, 0.023, 0.003, '#65645e')
  }
  box(2.66, top - 0.18, (last + backWall) / 2, 2.04, 0.36, last - backWall, grey)
  // From the entry the descending run is on the left. The open stair
  // continues out of sight, screened from the publicly modelled floor.
  contact(2.66, -9.187, 2.038, 0.365, 0.74)
  contact(0.55, -9.106, 0.31, 0.212, 0.68)
  const theta = -0.188,
    lower = kit.fixture(-1.91, -9.04, theta)
  function descent(u, y, v) {
    const c = Math.cos(theta),
      s = Math.sin(theta)
    return [-1.91 + u * c + v * s, y, -9.04 - u * s + v * c]
  }
  // The edge of the landing is oblique to the descending flight.
  lower.box(0, -0.17, 0.11, 2.13, 0.328, 0.25, grey)
  for (let i = 0; i < 16; i++) {
    const z = -(i + 0.5) * going
    lower.box(0, -(i + 1) * rise - 0.13, z, 2.13, 0.26, going, grey)
    lower.box(0, -(i + 1) * rise + 0.002, z + 0.105, 2.05, 0.004, 0.028, steel)
  }
  box(-1, -3.15, -12, 7, 0.26, 8, grey)
  // Ground-floor railing with splayed supports.
  const lip = [
    [-0.829, 0.921, -8.81],
    [-0.521, 0.92, -8.51],
    [1.602, 0.92, -8.36],
    [1.82, 0.933, -8.72],
  ]
  hand(lip)
  hand(lip.map(([x, y, z]) => [x, y - 0.818, z]))
  for (const [i, s] of [
    [0, 0],
    [1, 0.55],
    [2, -0.43],
    [3, -0.18],
  ]) {
    const [x, , z] = lip[i]
    rod([x + s, 0, z], [x, 0.92, z])
    contact(x + s, z, 0.11, 0.12)
  }
  for (const x of [1.82, 3.5]) {
    hand([
      [x, 0.933, -8.72],
      [x, 1.013, stepStart],
      [x, top + 0.899, last],
      [x, top + 0.89, last - 0.79],
    ])
    for (let j = 0; j <= 4; j++) {
      const t = j / 4,
        z = stepStart + t * (last - stepStart)
      const y = 1.013 + t * (top + 0.899 - 1.013)
      if (x > 3) {
        rod([x, y, z], [x, y - 0.121, z], 0.026)
        rod([x, y - 0.121, z], [x + 0.17, y - 0.121, z], 0.027)
      } else rod([x, t * top - 0.018, z], [x, y, z])
    }
    if (x < 3) rod([x, top, last - 0.77], [x, top + 0.89, last - 0.77])
  }
  for (const u of [-0.94, 0.95]) {
    const first = descent(u, 0.916, 0)
    const last = descent(u, 0.916 - 16 * rise, -16 * going)
    hand([[first[0], 0.916, -8.66], first, last], true)
    rod([first[0], 0, -8.68], [first[0], 0.916, -8.68])
    for (const i of [0, 4, 8, 12, 15]) {
      const v = -(i + 0.5) * going,
        y = 0.916 - (i + 0.5) * rise
      const end = descent(u, y, v)
      if (u > 0) rod(descent(u, -(i + 1) * rise - 0.01, v), end)
      else {
        rod(end, descent(u, y - 0.178, v))
        rod(descent(u, y - 0.178, v), descent(-1.134, y - 0.178, v))
      }
    }
  }
  // Thin walls below the descending stringers catch the return light.
  const wallEdge = (u, v) => descent(u, 0.933 + (v * rise) / going, v)
  const wallFoot = (u, v) => descent(u, -3.328, v)
  for (const u of [-1.2, -1.066]) {
    panel(wallEdge(u, 0), wallEdge(u, -16 * going), wallFoot(u, -16 * going), wallFoot(u, 0))
  }
  panel(
    wallEdge(-1.2, 0),
    wallEdge(-1.066, 0),
    wallEdge(-1.066, -16 * going),
    wallEdge(-1.2, -16 * going),
  )
  panel(wallEdge(-1.2, 0), wallEdge(-1.066, 0), wallFoot(-1.066, 0), wallFoot(-1.2, 0))
  lower.box(1.145, -1.731, -2.337, 0.158, 3.369, 4.75, '#a9a396')
  // Grey lower slab, warm step markers and skewed skylight.
  box(3.74, 5.65, -11.064, 0.16, 12.94, 5.975, plasterWhite)
  box(3.74, 7.824, -6.691, 0.16, 8.5, 3.071, plasterWhite)
  box(-3.271, 7.858, -7.154, 0.19, 8.436, 4.046, '#e7e6e0')
  box(-3.589, 4.61, -11.623, 0.24, 14.96, 5.346, '#c2c1bb')
  box(0.213, 7.842, -5.085, 7.12, 8.47, 0.215, '#dfdfdc')
  for (const i of [2, 6, 10]) {
    box(3.65, 0.358 + i * rise, stepStart - i * going, 0.038, 0.174, 0.218, '#fffcf5', 'light')
  }
  box(0.1, 4.36, -14.1, 9, 15.5, 0.24, '#dedbd3')
  box(0, 12.06, -10, 8.6, 0.26, 10.26, '#ebf6ff', 'light')
  sheet([-3.45, 8.51, -5.1], [3.68, 8.51, -5.1], [3.68, 9.08, -6.66], [-3.47, 9.037, -7.81], 0.58)
  sheet(
    [-3.37, 8.17, -5.38],
    [-2.1, 9.17, -5.1],
    [-0.84, 9.81, -13.98],
    [-3.57, 8.62, -13.985],
    0.47,
  )
  // The folded cheek and diagonal girder meet at a single ridge. Connect
  // each outline with matched points so the splayed return has no gaps.
  const a = [0.468, 0.003, -8.958],
    b = [0.72, 0.003, -9.171]
  const c = [-1.698, 6.9, -9.163],
    d = [-3.43, 6.345, -7.728]
  const foot = [0.392, -0.11, -9.095, 0.59],
    inner = [0.641, -0.08, -9.283, 0.59]
  const u = [-3.71, 6.21, -8.103, 0.47],
    v = [-1.971, 6.86, -9.361, 0.47]
  panel(a, b, c, d)
  panel(foot, u, v, inner)
  panel(b, inner, v, c)
  panel(a, d, u, foot)
  panel(d, c, v, u)
  panel(a, foot, inner, b)
  // The opposite cheek follows the lower flight, then fans back below
  // the open grate. An unbroken ledge carries both stringers.
  const q = [1.669, 0.517, -9.775, 0.56],
    r = [1.675, 2.306, -12.27, 0.29]
  const center = [-0.23, 0.17, -11.628, 0.41],
    l = [-0.157, 2.016, -12.208, 0.22]
  panel(b, q, r, l)
  panel(b, l, center, inner)
  panel(inner, [-0.58, -1.94, -13.65], [-0.92, 1, -12.37], center)
  panel(q, r, [1.64, top, last], [1.64, -0.02, -9.843])
  panel(a, b, q, [1.662, 0.006, -9.13])
  sheet(
    [-0.51, top, -12.136],
    [1.64, top, last],
    [1.64, top, backWall],
    [-0.41, top, backWall],
    0.264,
  )
  // Overlapping flares catch the light above the downward flight.
  panel(
    [-3.26, -2.95, -13.87, 0.35],
    [-3.6, -1, -8.51, 0.64],
    [-3.56, 5.6, -8.714, 0.36],
    [-2.106, 3.99, -13.85, 0.36],
  )
  const J = [-3.234, 1.616, -9.13, 0.84],
    K = [-2.27, 2.782, -10.548, 0.58],
    L = [-2.073, 4.757, -10.046, 0.46],
    M = [-3.229, 4.244, -9.074, 0.51]
  panel(J, K, L, M)
  panel(J, [-3.137, 1.43, -9.18, 0.47], [-2.146, 2.638, -10.59, 0.36], K)
  panel(K, [-2.146, 2.638, -10.59, 0.42], [-1.925, 4.805, -10.169, 0.31], L)
  lower.box(-1.161, 1.072, -0.48, 0.068, 0.734, 0.736, '#17191a')
  lower.box(-1.12, 1.104, -0.459, 0.052, 0.698, 0.049, steel, 'metal')
  lower.box(-1.173, 0.783, -0.475, 0.178, 0.078, 0.726, metal, 'metal')
  lower.box(0.394, 1.423, -4.364, 0.671, 0.742, 0.155, '#e4edf1', 'light')
  lower.box(0.396, 1.419, -4.275, 0.039, 0.741, 0.033, steel, 'metal')
  lower.box(0.391, 1.005, -4.368, 0.779, 0.115, 0.574, plasterWhite)
  panel([-2.106, 3.99, -13.85], [-3.56, 5.6, -8.714], [-4.41, 9.86, -8.663], [-3.06, 7.5, -13.85])
  panel([-2.106, 3.99, -13.85], [-3.06, 7.5, -13.85], [-0.26, 8.5, -13.85], [-0.69, 4.61, -13.85])
  sheet(
    [-3.73, 5.21, -10.32],
    [-1.51, 5.02, -11.54],
    [-0.51, 5.06, -13.61],
    [-3.2, 5.11, -13.73],
    0.418,
  )
  // Above the public landing, the steel return meets the wall by the
  // lobby opening. Keep the glass free of the inclined upper reveals.
  sheet(
    [0.714, 4.797, -7.996],
    [2.603, 4.797, -8.483],
    [3.695, 4.797, -5.112],
    [0.117, 4.797, -5.123],
    0.353,
  )
  sheet(
    [2.603, 4.797, -8.483],
    [3.724, 4.797, -8.483],
    [3.723, 4.797, -5.115],
    [3.695, 4.797, -5.112],
    0.353,
  )
  sheet(
    [3.727, 5.317, -8.751],
    [2.826, 5.329, -8.78],
    [2.18, 6.736, -13.953],
    [3.738, 6.651, -13.962],
    0.392,
  )
  panel(
    [0.117, 4.797, -5.123],
    [0.714, 4.797, -7.996],
    [0.973, 6.923, -7.91],
    [0.367, 7.054, -5.118],
  )
  panel(
    [0.973, 6.923, -7.91],
    [0.367, 7.054, -5.118],
    [-0.351, 6.736, -5.174],
    [0.679, 6.683, -7.785],
  )
  // Recessed overlooks in the folded west wall.
  sheet(
    [-2.148, 3.43, -13.926],
    [-0.91, 3.46, -13.911],
    [-1.381, 3.59, -13.419],
    [-2.147, 3.518, -13.212],
    0.124,
  )
  box(-1.63, 3.942, -13.92, 0.972, 0.934, 0.136, '#a7bdc5', 'light')
  box(-1.63, 3.937, -13.821, 0.968, 0.031, 0.067, steel, 'metal')
  sheet(
    [-2.02, 9.912, -10.15],
    [2.01, 10.76, -9.66],
    [1.42, 10.74, -13.81],
    [-2.66, 9.31, -12.94],
    0.64,
  )
  // Open steel return, thin crossbars, two strings and a glass guard.
  const home = [0.49, -12.77, 0.245]
  const ret = kit.fixture(...home)
  const tread = grating(kit, ...home)
  for (let i = 0; i < 16; i++) {
    const z = i * 0.294,
      y = 2.306 + i * 0.162
    ret.box(0, y, z, 1.68, 0.063, 0.042, steel, 'metal')
    tread(i, y, z)
    ret.box(0, y - 0.085, z - 0.02, 1.59, 0.117, 0.018, '#927665', 'metal')
    ret.box(0.743, y - 0.033, z, 0.035, 0.028, 0.034, '#ffe8b7', 'light')
  }
  for (const sign of [-1, 1]) {
    ret.box(sign * 0.748, 3.429, 2.277, 0.124, 0.214, 5.47, steel, 'metal', 0, -0.502)
    ret.box(sign * 0.798, 3.967, 2.26, 0.026, 1.01, 5.48, '#98c6d0', 'glass', 0, -0.502)
    ret.box(sign * 0.798, 3.51, 2.26, 0.061, 0.136, 5.48, '#748785', 'metal', 0, -0.502)
    ret.box(sign * 0.798, 4.54, 2.26, 0.043, 0.038, 5.48, metal, 'metal', 0, -0.502)
    ret.box(sign * 0.7, 4.328, 2.26, 0.051, 0.046, 5.373, '#99836a', 'metal', 0, -0.502)
    ret.box(sign * 0.678, 3.358, 2.26, 0.045, 0.047, 5.29, '#ffe2b2', 'light', 0, -0.502)
    if (sign > 0)
      ret.box(0.837, 3.372, 2.264, 0.06, 0.036, 5.31, '#ffe8c8', 'light', 0, -0.502)
    for (let i = 0; i <= 3; i++) {
      const z = 0.092 + i * 1.426,
        y = 4.328 + 0.55 * (z - 2.26)
      ret.box(sign * 0.752, y, z, 0.103, 0.029, 0.025, metal, 'metal')
      if (i && i < 3) ret.box(sign * 0.798, y - 0.34, z, 0.032, 1.071, 0.014, metal, 'metal')
    }
  }
  finish()
}
