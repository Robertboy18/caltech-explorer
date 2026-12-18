import { TorusGeometry } from 'three'

// The stationary landmark outside Fleming. Positions use three B23 clusters
// on the entrance apron. The silhouette and spoke pattern are fitted to the
// January 2024 west view. The game uses a separate depot on Olive Walk.
const angle = -0.18,
  x = 197.708,
  z = 97.81,
  c = Math.cos(angle),
  s = Math.sin(angle)
export const cannonSite = [x, z]
const radius = 0.704,
  track = 0.867,
  red = '#bd3c37',
  oxblood = '#872929',
  iron = '#382f2b'
const tau = Math.PI * 2

// A turned strip (radii on either end). Profile changes share ring vertices.
// Supply the mapping for a wheel, a hub or the long copper-coloured surface.
function turn(b, point, n, bands) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      t = (tau * (i + 1)) / n
    for (let j = 1; j < bands.length; j++) {
      const [u, r] = bands[j - 1],
        [v, R, color] = bands[j]
      b.quad(point(u, r, a), point(u, r, t), point(v, R, t), point(v, R, a), color)
    }
  }
}

function wheel(b, p, side) {
  const gray = '#87939c',
    light = '#a2aaaf',
    edge = '#495257'
  const center = track * side
  const ring = (u, r, t) => p(center + side * u, radius + Math.cos(t) * r, Math.sin(t) * r)
  turn(b, ring, 40, [
    [-0.042, 0.625],
    [-0.042, 0.692, gray],
    [-0.049, radius, edge],
    [0.049, radius, iron],
    [0.042, 0.692, edge],
    [0.042, 0.625, light],
    [-0.042, 0.625, edge],
  ])
  // The spokes fan out slightly from the raised centre casting.
  for (let i = 0; i < 16; i++) {
    const t = (tau * i) / 16 + 0.032
    const A = ring(-0.018, 0.109, t - 0.17),
      B = ring(-0.018, 0.109, t + 0.17)
    const C = ring(0.039, 0.109, t + 0.17),
      D = ring(0.039, 0.109, t - 0.17)
    const a = ring(-0.026, 0.632, t - 0.032),
      d = ring(0.023, 0.632, t - 0.032)
    const f = ring(-0.026, 0.632, t + 0.032),
      g = ring(0.023, 0.632, t + 0.032)
    b.quad(A, B, f, a, gray)
    b.quad(D, d, g, C, light)
    b.quad(A, a, d, D, edge)
    b.quad(B, C, g, f, gray)
    if (!(i % 2)) {
      const pt = ring(0.044, 0.656, t)
      b.box(...pt, 0.009, 0.012, 0.068, edge, angle, 0, t - Math.PI / 2)
    }
  }
  turn(b, ring, 20, [
    [-0.136, 0.043],
    [-0.11, 0.127, iron],
    [0.012, 0.14, edge],
    [0.037, 0.158, light],
    [0.061, 0.157, iron],
    [0.067, 0.111, edge],
    [0.113, 0.087, iron],
    [0.15, 0.084, '#6b4938'],
    [0.166, 0.014, iron],
    [0.166, 0, iron],
  ])
  for (let i = 0; i < 8; i++)
    b.box(...ring(0.071, 0.131, (tau * i) / 8), 0.024, 0.018, 0.019, '#856752', angle)
}

function carriage(b, p) {
  const box = (u, h, v, w, H, d, k, tilt = 0) => b.box(...p(u, h, v), w, H, d, k, angle, 0, tilt)
  box(0, radius, 0, 2.006, 0.11, 0.128, iron)
  for (const j of [-1, 1]) {
    const u = j * 0.204
    // Side plates and tapered trail. Keep the small raised edge instead
    // of drawing dark lines across the panels in the distance.
    const stations = [
      [-0.226, 0.654, 0.855],
      [0.067, 0.615, 1.683],
      [0.336, 0.542, 1.705],
      [0.762, 0.442, 1.034],
      [1.182, 0.382, 0.695],
      [2.674, 0.045, 0.285],
      [2.892, 0.036, 0.19],
      [3.021, 0.142, 0.151],
    ]
    for (let i = 1; i < stations.length; i++) {
      const [v, h, H] = stations[i - 1],
        [V, t, T] = stations[i]
      const pts = (k) => [p(u + k, h, v), p(u + k, t, V), p(u + k, T, V), p(u + k, H, v)]
      const a = pts(j * 0.026),
        f = pts(-j * 0.026)
      b.quad(...a, i > 4 ? '#9b2921' : red, 0.77)
      b.quad(...f, oxblood)
      for (let k = 0; k < 4; k++) {
        if ((k === 1 && i < stations.length - 1) || (k === 3 && i > 1)) continue
        const l = (k + 1) % 4
        b.quad(a[k], f[k], f[l], a[l], oxblood)
      }
      box(
        u,
        (H + T) / 2,
        (v + V) / 2,
        0.079,
        0.029,
        Math.hypot(T - H, V - v),
        '#bd4436',
        Math.atan2(H - T, V - v),
      )
      for (let n = 1; n < 4; n++)
        box(u + j * 0.03, h + n * (H - h) * 0.237, v + 0.009, 0.024, 0.031, 0.031, oxblood)
    }
    box(u, 0.389, 1.642, 0.078, 0.051, 2.173, oxblood, 0.229)
    const center = (v, r, t) => p(u + j * v, 1.717 + Math.cos(t) * r, 0.217 + Math.sin(t) * r)
    turn(b, center, 16, [
      [-0.046, 0.109],
      [0.067, 0.11, oxblood],
      [0.077, 0.082, red],
      [0.091, 0.062, iron],
      [0.091, 0, '#211f21'],
    ])
    for (const v of [1.737, 2.44]) {
      const h = 0.69 - (v - 1.18) * 0.239
      box(u, h, v, 0.046, 0.134, 0.049, iron)
      if (j > 0) box(0, h + 0.072, v, 0.454, 0.045, 0.065, '#65453b')
    }
  }
  box(0, 0.694, 0.116, 0.43, 0.199, 0.43, oxblood)
  box(0, 0.144, 2.826, 0.417, 0.136, 0.293, oxblood, 0.16)
}

function bronze(b, p) {
  const hue = '#8f5440',
    brown = '#653a30',
    lip = '#b6805e'
  const a = 0.585,
    ca = Math.cos(a),
    sa = Math.sin(a)
  const outline = (v, r, t) =>
    p(Math.cos(t) * r, 1.729 - v * sa + Math.sin(t) * r * ca, 0.217 + v * ca + Math.sin(t) * r * sa)
  turn(b, outline, 40, [
    [-2.37, 0],
    [-2.37, 0.086, '#281d1d'],
    [-2.37, 0.109, lip],
    [-2.343, 0.114, brown],
    [-0.873, 0.131, hue],
    [-0.867, 0.143, lip],
    [-0.805, 0.144, brown],
    [0.009, 0.156, brown],
    [0.02, 0.162, lip],
    [0.044, 0.162, brown],
    [0.055, 0.155, brown],
    [1.111, 0.173, hue],
    [1.132, 0.179, brown],
    [1.19, 0.177, hue],
    [1.238, 0.114, brown],
    [1.25, 0, brown],
  ])
}

// A short run of the chain lies on the bricks in both west views.
// It follows the grade and is low enough to step or roll over.
function chain(b, p, ground) {
  const link = new TorusGeometry(1, 0.218, 4, 8)
  const curve = (t) =>
    p(
      -0.04 - 0.943 * t + 0.095 * Math.sin(t * 13.2),
      0,
      2.939 + 1.512 * t + 0.068 * Math.sin(8 * t),
    )
  for (let i = 0; i < 23; i++) {
    const t = i / 22,
      [a, , d] = curve(t),
      [u, , v] = curve(t + 0.01)
    const yaw = Math.atan2(d - v, u - a)
    b.shape(
      link,
      a,
      ground(a, d) + (i % 2 ? 0.041 : 0.02),
      d,
      0.066,
      0.035,
      0.043,
      iron,
      yaw,
      0,
      i % 2 ? 0.21 : 1.31,
    )
  }
  link.dispose()
}

function outline(contacts, p) {
  function box(u, v, w, d, lo, hi) {
    const [a, b, c] = p(u, lo, v)
    contacts.box(a, c, w, d, angle, b, b + hi - lo)
  }
  for (const j of [-1, 1]) {
    box(track * j, 0, 0.112, 1.39, 0.183, 1.222)
    box(track * j, 0, 0.11, 0.878, -0.045, 1.43)
  }
  box(0, 0, 1.991, 0.204, 0.584, 0.811)
  box(0, 0.334, 0.49, 1.137, 0.53, 1.748)
  for (let i = 0; i < 5; i++)
    box(0, 1.011 + i * 0.445, 0.494, 0.491, 0.302 - i * 0.099, 0.944 - i * 0.138)
  // The high end projects over open air. Keep the view clear underneath.
  for (let i = -6; i <= 3; i++) {
    const v = i * 0.336
    box(0, 0.217 + v, 0.29, 0.359, 1.46 - v * 0.626, 2.011 - v * 0.626)
  }
}

export function flemingCannon(b, ground) {
  const y = ground(x, z)
  const p = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v]
  for (const j of [-1, 1]) {
    const [a, , d] = p(j * track, 0, 0),
      offset = ground(a, d) - y
    wheel(b, (u, h, v) => p(u, h + offset, v), j)
  }
  carriage(b, p)
  bronze(b, p)
  chain(b, p, ground)
  outline(b.contacts, p)
}

// Ground contact stays beneath the wheels even at noon and on Low.
export function carriageShade(ctx) {
  ctx.save()
  ctx.translate(x, z)
  ctx.rotate(-angle)
  function shade(u, v, w, d, alpha) {
    ctx.save()
    ctx.translate(u, v)
    ctx.scale(w, d)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(42,26,22,' + alpha + ')')
    g.addColorStop(1, '#2a1a1600')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  shade(0, 0.822, 1.14, 2.6, 0.38)
  for (const j of [-1, 1]) shade(j * track, 0, 0.237, 0.62, 0.78)
  shade(0, 2.824, 0.64, 0.532, 0.67)
  ctx.restore()
}
