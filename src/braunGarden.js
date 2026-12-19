import * as T from 'three'
import { gymPoint, gymYaw, bedDepth, bedRadius } from './braunPlan'

const { PI, sin, cos } = Math
const round = new T.CylinderGeometry(1, 1, 1, 56)
const sphere = new T.SphereGeometry(1, 14, 10)
const small = new T.SphereGeometry(1, 9, 6)
const twig = new T.CylinderGeometry(0.78, 1, 1, 8)
const brass = '#5a4639',
  burnished = '#766458',
  shade = '#45342a'

// A study of a beaver sitting upright. Build a single curved silhouette for
// belly, shoulders and haunches, then the overlapping bronze relief details.
function bronze(b, x, y, z) {
  const yaw = gymYaw + 0.184
  const pt = (u, h, v) => [x + cos(yaw) * u + sin(yaw) * v, y + h, z - sin(yaw) * u + cos(yaw) * v]
  function oval(u, h, v, w, H, d, tint = brass, tilt = 0, turn = 0) {
    b.shape(w < 0.09 ? small : sphere, ...pt(u, h, v), w, H, d, tint, yaw + turn, 0, tilt)
  }
  function branch(a, c, r, finish = burnished) {
    const [dx, dy, dz] = c.map((v, i) => v - a[i])
    b.shape(
      twig,
      ...pt(...a.map((v, i) => (v + c[i]) * 0.5)),
      r,
      Math.hypot(dx, dy, dz),
      r,
      finish,
      yaw + Math.atan2(dx, dz),
      0,
      Math.atan2(Math.hypot(dx, dz), dy),
    )
  }
  const profile = new T.CatmullRomCurve3(
    [
      [0.22, 0.62, 0.19],
      [0.336, 0.71, 0.312],
      [0.416, 0.89, 0.356],
      [0.447, 1.07, 0.387],
      [0.402, 1.32, 0.353],
      [0.321, 1.5, 0.286],
      [0.216, 1.71, 0.21],
      [0.142, 1.86, 0.105],
      [0, 1.89, 0],
    ].map((p) => new T.Vector3(...p)),
  )
  let prev
  for (let j = 0; j <= 22; j++) {
    const { x: w, y: h, z: d } = profile.getPoint(j / 22)
    const ring = []
    for (let i = 0; i < 32; i++) {
      const a = (PI * i) / 16 + 0.085 * sin(j * 0.43),
        k = 1 + 0.013 * sin(97 * i + 71 * j)
      ring.push(pt(k * w * cos(a), h, k * d * sin(a) + 0.18 * (h - 1.41)))
    }
    if (prev)
      for (let i = 0; i < 32; i++) {
        const a = (i + 1) % 32
        b.quad(prev[i], ring[i], ring[a], prev[a], brass, 0.94)
      }
    prev = ring
  }
  // The head projects beyond the chest. Flatten the muzzle, cup the ears
  // and pick out the raised rims of the nostrils and eyes.
  oval(0, 1.79, 0.151, 0.242, 0.226, 0.277, brass, 0.17)
  oval(0, 1.788, 0.335, 0.166, 0.135, 0.193, burnished, -0.019)
  oval(0, 1.741, 0.424, 0.121, 0.071, 0.086, brass)
  oval(0, 1.834, 0.49, 0.089, 0.048, 0.05, shade)
  oval(0, 0.651, -0.52, 0.166, 0.057, 0.493, brass, 0.047)
  for (const k of [-1, 1]) {
    oval(0.186 * k, 1.873, 0.061, 0.042, 0.079, 0.064, burnished, -0.46, -0.14 * k)
    oval(0.212 * k, 1.879, 0.086, 0.021, 0.048, 0.035, shade)
    oval(0.16 * k, 1.864, 0.322, 0.042, 0.039, 0.042, burnished)
    oval(0.17 * k, 1.865, 0.335, 0.034, 0.031, 0.034, '#2d2421')
    oval(0.173 * k, 1.877, 0.359, 0.012, 0.008, 0.008, '#c4a077')
    oval(0.049 * k, 1.841, 0.533, 0.017, 0.012, 0.009, '#241c1a')
    // Flippers and forearms with the tips turned in around the stick.
    oval(0.241 * k, 0.695, 0.143, 0.124, 0.098, 0.256, brass, 0.046, 0.15 * k)
    oval(0.263 * k, 1.404 + 0.049 * k, 0.241, 0.125, 0.136, 0.251, brass, -0.545, -0.45 * k)
    oval(0.169 * k, 1.533 + 0.054 * k, 0.409, 0.102, 0.079, 0.141, brass, -0.37, -0.55 * k)
    for (let n = -1; n <= 1; n++) {
      oval(
        0.12 * k,
        1.559 + 0.046 * n + 0.054 * k,
        0.496 - 0.01 * n,
        0.08,
        0.023,
        0.049,
        burnished,
        -0.06,
        -0.26 * k,
      )
      oval(0.255 * k + 0.046 * n, 0.679, 0.341, 0.024, 0.031, 0.082, burnished, 0.145)
    }
  }
  branch([-0.379, 1.259, 0.398], [0.469, 1.868, 0.508], 0.021)
  branch([0.3, 1.745, 0.485], [0.426, 1.732, 0.528], 0.013, brass)
}

export function gymGarden(b, ground, tuft) {
  const [x, z] = gymPoint(0, bedDepth),
    y = ground(x, z)
  for (const [h, r, t, color] of [
    [0.037, 1.68, 0.28, '#905039'],
    [0.234, 1.685, 0.236, '#d5c3a3'],
    [0.355, 1.71, 0.046, '#a4947c'],
    [0.407, bedRadius, 0.098, '#decca8'],
    [0.465, 1.715, 0.036, '#e9d3af'],
    [0.492, 1.375, 0.029, '#96704d'],
    [0.546, 0.612, 0.137, '#6b5845'],
    [0.616, 0.553, 0.042, '#716e6b'],
  ])
    b.shape(round, x, y + h, z, r, t, r, color)
  const start = b.count
  bronze(b, x, y, z)
  ;(b.curved ??= []).push([start, b.count])
  for (let i = 0; i < 17; i++) {
    const a = (2 * PI * i) / 17,
      d = 1.07 + 0.047 * sin(i * 7)
    tuft(d * cos(a), bedDepth + d * sin(a), y + 0.501, 0.261 + 0.11 * sin(i * 5), i)
    if (i % 3) continue
    for (let j = 0; j < 5; j++) {
      const g = a + 0.052 * j,
        r = 0.766 + 0.045 * cos(j),
        h = 0.671 + 0.082 * sin(71 * j)
      const [u, v] = gymPoint(r * cos(g), bedDepth + r * sin(g))
      b.box(u, y + (h + 0.47) / 2, v, 0.009, h - 0.47, 0.009, '#657538')
      b.shape(small, u, y + h, v, 0.034, 0.026, 0.034, j % 2 ? '#ec6127' : '#ca4927')
    }
  }
}
