import * as T from 'three'
import { gymPoint, gymYaw, bedDepth, bedRadius } from './braunPlan'

const { PI, sin, cos } = Math
const round = new T.CylinderGeometry(1, 1, 1, 56)
const sphere = new T.SphereGeometry(1, 14, 10)
const small = new T.SphereGeometry(1, 9, 6)
const twig = new T.CylinderGeometry(0.78, 1, 1, 8)
const plate = new T.BoxGeometry()
// The open upper half of a sphere, sunk in the soil under each tuft.
const mound = new T.SphereGeometry(1, 8, 2, 0, 2 * PI, 0, PI / 2)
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
    // Flippers and forearms with the tips turned in around the stick.
    oval(0.241 * k, 0.695, 0.143, 0.124, 0.098, 0.256, brass, 0.046, 0.15 * k)
    oval(0.263 * k, 1.404 + 0.049 * k, 0.241, 0.125, 0.136, 0.251, brass, -0.545, -0.45 * k)
    oval(0.169 * k, 1.533 + 0.054 * k, 0.409, 0.102, 0.079, 0.141, brass, -0.37, -0.55 * k)
    b.fine?.(() => {
      oval(0.212 * k, 1.879, 0.086, 0.021, 0.048, 0.035, shade)
      oval(0.16 * k, 1.864, 0.322, 0.042, 0.039, 0.042, burnished)
      oval(0.17 * k, 1.865, 0.335, 0.034, 0.031, 0.034, '#2d2421')
      oval(0.173 * k, 1.877, 0.359, 0.012, 0.008, 0.008, '#c4a077')
      oval(0.049 * k, 1.841, 0.533, 0.017, 0.012, 0.009, '#241c1a')
      for (let n = -1; n <= 1; n++) {
        oval(.12 * k, 1.559 + .046 * n + .054 * k, .496 - .01 * n,
          .08, .023, .049, burnished, -.06, -.26 * k)
        oval(.255 * k + .046 * n, .679, .341, .024, .031, .082, burnished, .145)
      }
    })
  }
  branch([-0.379, 1.259, 0.398], [0.469, 1.868, 0.508], 0.021)
  branch([0.3, 1.745, 0.485], [0.426, 1.732, 0.528], 0.013, brass)
}

// A dome of tangled twigs piled against the beaver's belly, as in the
// walking tour (EKd2U2vM5dw at 2921 s) and a 2023 visit (gWmACDtBu14 at 36 s).
// Sticks lie across one another in every direction. The tail and the
// inscription stay free. Sizes are estimates.
function nest(b, pt) {
  const colors = ['#c3a684', '#957559', '#e0caa4', '#836447', '#cdb391']
  b.shape(mound, ...pt(0, .6, .3), .52, .22, .3, '#8a6e55', gymYaw)
  for (let i = 0; i < 36; i++) {
    // Start on the stone, low, then reach across the front of the pile.
    const u = -.46 + .92 * ((i * .618) % 1), v = .1 + .24 * ((i * .371) % 1)
    const h = .58 + .032 * ((i * .233) % 1)
    const turn = (u > 0 ? PI : 0) + 1.15 * sin(i * 5.7)
    const length = .34 + .3 * ((i * .463) % 1)
    const U = u + length * cos(turn), V = Math.min(.66, Math.max(0, v + length * sin(turn)))
    const H = h + .05 + .25 * ((i * .771) % 1)
    const run = Math.hypot(U - u, V - v), rise = H - h
    b.box(...pt((u + U) / 2, (h + H) / 2, (v + V) / 2), Math.hypot(run, rise), .014, .018,
      colors[i % colors.length], gymYaw - Math.atan2(V - v, U - u), Math.atan2(rise, run))
  }
  // Thinner brush lies over the crown of the pile.
  for (let i = 0; i < 64; i++) {
    const a = 2.39996 * i, out = Math.sqrt((i + .5) / 64)
    const u = .54 * out * cos(a), v = .3 + .3 * out * sin(a)
    const turn = 1.7 * i + sin(i), half = .1 + .09 * ((i * .618) % 1)
    const h = .62 + .23 * (1 - out * out), tilt = .07 * sin(2.3 * i)
    const end = (s, up) => pt(u + s * half * cos(turn), h + s * tilt + up,
      Math.min(.66, v + s * half * sin(turn)))
    b.quad(end(-1, 0), end(1, 0), end(1, .014), end(-1, .014), colors[(i + 2) % colors.length], .85)
  }
}

// Silvery fescue. Blades leave a shared crown, arch over and droop to the
// soil, so neighbouring mounds run into a soft ring. Sizes are estimates.
function fescue(b, pt, u, v, r, index) {
  const colors = ['#b7c9bb', '#c8cdb2', '#a1b9ac', '#d2d1b3', '#93aa9d']
  const base = .49
  const start = b.count
  // A low, dark heart keeps the soil from showing through the crown.
  b.shape(mound, ...pt(u, base, v), r * .42, r * .34, r * .42, '#718478', gymYaw + index)
  ;(b.curved ??= []).push([start, b.count])
  b.fine?.(() => {
    for (let i = 0; i < 42; i++) {
      const out = (i + .5) / 42, a = 2.39996 * i + index
      const jitter = sin(7.3 * i + index), twist = .24 * sin(3.1 * i)
      // Garden coordinates: d along the blade's bearing and side across it.
      const at = (d, h, bend, side) => [u + d * cos(a + bend) - side * sin(a), h,
        v + d * sin(a + bend) + side * cos(a)]
      const crown = base + r * (.92 - .4 * out + .16 * jitter)
      const near = r * (.2 + .2 * out), far = r * (.55 + .36 * out)
      const drop = crown - r * (.08 + .12 * out), end = r * (.82 + .52 * out + .1 * jitter)
      const points = [
        at(r * .18 * out, base, 0, 0),
        at(near, crown, twist * .3, -.012), at(near, crown, twist * .3, .012),
        at(far, drop, twist * .7, -.009), at(far, drop, twist * .7, .009),
        at(end, base + r * (.34 - .32 * out + .08 * jitter), twist, 0),
      ]
      // Nothing may lie over the inscription at the front.
      if (points.some(([x, , z]) => Math.abs(x) < .27 && z > .62)) continue
      const [root, L, R, l, q, tip] = points.map(p => pt(...p))
      const color = colors[i % colors.length]
      b.vertex(...root, color, .68)
      for (const p of [R, L, L, R, q, L, q, l, l, q]) b.vertex(...p, color)
      b.vertex(...tip, color, .78)
    }
  })
}

// Dimensions are estimates. Both the lettering and its metal back follow
// the grade at the centre of the planter, independently of the gym sill.
function dedication(b, pt) {
  const pitch = -.84, height = .663, offset = .856
  b.shape(plate, ...pt(0, height, offset), .437, .334, .022, '#594b40', gymYaw, 0, pitch)
  for (const s of [-1, 1]) b.shape(plate, ...pt(s * .149, .571, offset), .028, .169, .034, shade, gymYaw)
  const front = []
  for (const y of [-.159, .159])
    for (const x of [-.21, .21])
      front.push(pt(x, height + y * cos(pitch) - .014 * sin(pitch),
        offset + y * sin(pitch) + .014 * cos(pitch)))
  return front
}

export function gymGarden(b, ground) {
  const [x, z] = gymPoint(0, bedDepth),
    y = ground(x, z)
  for (const [h, r, t, color] of [
    [0.037, 1.68, 0.28, '#905039'],
    [0.234, 1.685, 0.236, '#d5c3a3'],
    [0.355, 1.71, 0.046, '#a4947c'],
    [0.407, bedRadius, 0.098, '#decca8'],
    [0.465, 1.715, 0.036, '#e9d3af'],
    [0.492, 1.375, 0.029, '#584635'],
    [0.546, 0.612, 0.137, '#6b5845'],
    [0.616, 0.553, 0.042, '#9b958a'],
  ])
    b.shape(round, x, y + h, z, r, t, r, color)
  const start = b.count
  bronze(b, x, y, z)
  ;(b.curved ??= []).push([start, b.count])
  const pt = (u, h, v) => {
    const [X, Z] = gymPoint(u, bedDepth + v)
    return [X, y + h, Z]
  }
  b.fine?.(() => nest(b, pt))
  // A ring inside the coping, parted at the front for the inscription,
  // then a few smaller tufts closing the soil beside and behind the tail.
  for (let i = 0; i < 13; i++) {
    const a = PI / 2 + .54 + i * (2 * PI - 1.08) / 12
    const d = 1.04 + .05 * sin(i * 7)
    fescue(b, pt, d * cos(a), d * sin(a), .42 + .04 * sin(i * 5), i)
  }
  fescue(b, pt, 0, -.76, .33, 13)
  return dedication(b, pt)
}
