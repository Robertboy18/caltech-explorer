import * as T from 'three'
import { gymPoint, gymYaw, bedDepth, bedRadius } from './braunPlan'

const { PI, sin, cos } = Math
const round = new T.CylinderGeometry(1, 1, 1, 56)
const sphere = new T.SphereGeometry(1, 14, 10)
const small = new T.SphereGeometry(1, 9, 6)
const twig = new T.CylinderGeometry(0.78, 1, 1, 8)
const plate = new T.BoxGeometry()
const clump = new T.SphereGeometry(1, 6, 3)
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

// A shallow tangle of sticks in front of the plinth, behind the inscription.
// Leave the tail and the outside of the stone rim free.
function lodge(b, pt) {
  for (let i = 0; i < 64; i++) {
    // Start in the stone and fan out tangentially. The front tips stop
    // short of the tilted plaque, even along the longest sticks.
    const a = i * 2.4, yaw = -a - PI / 2 + .18 * sin(i)
    const run = .279 + .082 * cos(i * .8)
    const rise = .086 + .079 * sin(i * 13.7)
    const u = .562 * cos(a) + run / 2 * cos(yaw)
    const v = .492 * sin(a) - run / 2 * sin(yaw)
    b.box(...pt(u, .596 + rise / 2, v), Math.hypot(run, rise), .014, .018,
      i % 2 ? '#685142' : '#3c302a', gymYaw + yaw, Math.atan2(rise, run))
  }
}

// Keep the blue-green mounds at a distance. Close to the bed the long
// grass bends back down over its edges instead of ending in stiff spikes.
function fescue(b, pt, u, v, w, index) {
  const colors = ['#86a88d', '#b9bf8e', '#799787', '#92aa77']
  b.shape(clump, ...pt(u, .528, v), w * .64, w * .51, w * .64, '#708664', gymYaw + index)
  b.fine?.(() => {
    for (let i = 0; i < 26; i++) {
      const a = 2.4 * i + index, c = cos(a), s = sin(a)
      const reach = .43 + .021 * i
      const crest = .92 - reach * .38 + .11 * sin(7 * i)
      const at = (r, h, side) =>
        pt(u + w * (r * c - side * s), .501 + w * h, v + w * (r * s + side * c))
      const left = at(reach * .55, crest, -.026), right = at(reach * .55, crest, .026)
      const color = colors[i % colors.length]
      b.quad(at(.1, 0, -.06), at(.1, 0, .06), right, left, color, .5)
      b.quad(left, right, at(reach, crest - reach * .31, .004),
        at(reach, crest - reach * .31, -.004), color, .91)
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
    [0.616, 0.553, 0.042, '#716e6b'],
  ])
    b.shape(round, x, y + h, z, r, t, r, color)
  const start = b.count
  bronze(b, x, y, z)
  ;(b.curved ??= []).push([start, b.count])
  const pt = (u, h, v) => {
    const [X, Z] = gymPoint(u, bedDepth + v)
    return [X, y + h, Z]
  }
  b.fine?.(() => lodge(b, pt))
  for (let i = 0; i < 16; i++) {
    if (i === 4 || i === 12) continue
    // Leave room for the inscription even when the outer blades droop.
    const a = PI * i / 8 + (i === 3 ? -.116 : i === 5 ? .116 : 0)
    const d = 1.067 + .047 * sin(i * 7)
    fescue(b, pt, d * cos(a), d * sin(a), .338 + .042 * sin(i * 5), i)
  }
  return dedication(b, pt)
}
