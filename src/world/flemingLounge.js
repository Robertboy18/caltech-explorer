import { ExtrudeGeometry, Shape } from 'three'
import { bench, foosball, poolTable } from '../roomFurniture'
import { houseLamp } from '../flemingDining'
import { coffer, cream, sides, walnut } from '../roomDetails'
import { courtGlass } from './courtGlass'
import { hallArch, exitSign } from './flemingDoors'

const pi = Math.PI
const exit = 15.46, rear = 21.68
const lawn = 13.76
const plaster = '#f1e4cc'

// Fleming's tour turns from the billiard table through a pointed opening
// into the dining aisle. The two rooms share a floor and a camera. The
// span, ceiling heights and furniture offsets are estimates from the doors.
function partition({ box, solid, profile, w, d, h }) {
  const { left, right } = hallArch
  for (const [a, b] of [[-w, -right], [-left, left], [right, w]]) {
    const x = (a + b) / 2
    box(x, h / 2, d + .1, b - a, h, .2, '#e3dbce')
    solid(x, d + .1, b - a, .2, false)
  }
  const half = (right - left) / 2
  const shape = new Shape()
  shape.moveTo(-half, h)
  shape.lineTo(-half, 2.15)
  shape.quadraticCurveTo(-half, 2.81, 0, 3.18)
  shape.quadraticCurveTo(half, 2.81, half, 2.15)
  shape.lineTo(half, h)
  shape.closePath()
  const arch = profile('Fleming arch', 'matte', new ExtrudeGeometry(shape, {
    depth: .2, curveSegments: 10, bevelEnabled: false,
  }))
  for (const s of sides) {
    const x = s * (left + half)
    arch(x, 0, d, plaster)
    for (const edge of sides)
      box(x + edge * (half + .064), 1.68, d + .222, .128, 3.36, .044, cream)
    box(x, 3.42, d + .222, 2 * half + .256, .12, .044, cream)
  }
}

// A thin wall can lie between adjacent visibility samples. Check both
// faces, including the crown defined by the same quadratic as the mesh.
function occludes(d, from, to) {
  const dz = to.z - from.z
  if (!dz) return false
  const { left, right } = hallArch
  for (const z of [d, d + .2]) {
    const t = (z - from.z) / dz
    if (t < 0 || t > 1) continue
    const x = Math.abs(from.x + t * (to.x - from.x))
    if (x < left || x > right) return true
    const u = Math.sqrt(2 * Math.min(x - left, right - x) / (right - left))
    if (from.y + t * (to.y - from.y) > 2.15 + 1.32 * u - .29 * u * u) return true
  }
  return false
}

function panelling(f, width) {
  f.box(0, .612, .039, width, 1.224, .078, walnut, 'wood')
  f.box(0, .101, .069, width, .202, .102, '#452516', 'wood')
  f.box(0, 1.237, .066, width, .07, .132, '#875135', 'wood')
  const n = Math.max(1, Math.round(width / .97))
  for (let i = 0; i < n; i++) {
    const u = width * ((i + .5) / n - .5)
    f.box(u, .688, .088, width / n - .128, .872, .02, '#522e1c', 'wood')
    f.box(u, .688, .101, width / n - .185, .81, .022, '#875032', 'wood')
  }
}

// The mosaic Fs are abstract colored tiles. No personal images or names.
function emblem(f, y) {
  const shades = ['#391819', '#c4a074', '#8d3634', '#482f36', '#725e59', '#e2c898']
  for (let j = 0; j < 9; j++) {
    const cols = j < 2 ? 7 : j === 4 ? 5 : j === 8 ? 4 : 2
    for (let i = 0; i < cols; i++) {
      const u = .135 * (i - (j === 8 ? 4 : 3))
      f.box(u, y + (4 - j) * .154, .006, .135, .154, .012, shades[(i * 11 + j * 7 + i * j) % 6])
    }
  }
}

function gardenDoor(k, s, z) {
  const f = k.fixture(s * (k.w - .108), z, -s * pi / 2)
  k.dayPanes.push(courtGlass(s > 0 ? 'lawn' : 'court')(f, 1.57, 2.04, 3.05))
  f.box(0, 1.574, .043, .107, 3.148, .094, cream)
  for (const s of sides)
    f.box(s * 1.03, 1.574, -.009, .126, 3.148, .198, cream)
  for (const [y, h] of [[.154,.308],[2.383,.145],[3.132,.12]])
    f.box(0, y, y > 3 ? .002 : .052, 2.16, h, y > 3 ? .22 : .12, cream)
  for (const side of sides) {
    f.box(side * .091, 1.029, .078, .096, .31, .156, '#5e5a51', 'metal')
    f.box(side * .219, 1.08, .174, .267, .039, .046, '#898786', 'metal')
    f.box(side * .739, 2.281, .132, .36, .08, .084, '#64605b', 'metal')
  }
  f.box(0, 3.43, -.062, .64, .24, .092, cream)
  f.panel(0, 3.43, -.014, .62, .22, exitSign())
}

function shell(k) {
  const { box, w, d, fixture } = k
  const start = d + .2, depth = rear - start, mid = start + depth / 2
  const h = 4.67
  partition(k)
  for (const s of sides) box(s * (w + .1), h / 2, mid, .2, h, depth, plaster)
  box(0, h / 2, rear + .1, w * 2, h, .2, plaster)
  box(0, h + .08, mid, w * 2, .16, depth, plaster)
  coffer({ box: fixture(0, mid, 0).box, w, d: depth / 2, h }, 4, 3, '#774429', '#b58a62')
  houseLamp(k, h, 16.51, .57)

  panelling(fixture(0, start, 0), 2 * (hallArch.left - .13))
  for (const s of sides) {
    const z = s < 0 ? exit : lawn
    panelling(fixture(s * (hallArch.right + w) / 2, start, 0), w - hallArch.right - .26)
    for (const [a,b] of [[start, z - 1.092], [z + 1.092, rear]])
      panelling(fixture(s * w, (a + b) / 2, -s * pi / 2), b - a)
    gardenDoor(k, s, z)
  }
  for (const [a,b] of [[-w + .13, -1.16], [1.16, w - .13]])
    panelling(fixture((a + b) / 2, rear, pi), b - a)

  const doors = fixture(0, rear, pi)
  const crown = new Shape()
  crown.moveTo(-1.16, 0)
  crown.quadraticCurveTo(0, .32, 1.16, 0)
  crown.closePath()
  k.profile('Door crown', 'matte', new ExtrudeGeometry(crown, {
    depth: .084, curveSegments: 12, bevelEnabled: false,
  }))(0, 2.64, rear - .084, '#442211')
  for (const s of sides) {
    doors.box(s * .58, 1.32, .042, 1.146, 2.64, .084, '#462213', 'wood')
    for (const y of [.72, 1.906])
      doors.box(s * .58, y, .091, .862, .921, .028, '#5a2e1a', 'wood')
    doors.box(s * .083, 1.084, .127, .038, .178, .09, '#ceb06e', 'metal')
  }

  // Two mostly drawn sets, with a narrow line of light at the fold.
  for (const z of [17.88, 20.36]) {
    const f = fixture(-w, z, pi / 2)
    f.drum(0, 3.67, .26, .036, 2.42, .036, '#24201e', 'metal', 0, 0, pi / 2)
    f.box(0, 1.79, .176, .046, 3.48, .017, '#efe8d5', 'light')
    for (const s of sides) {
      f.box(s * 1.16, 3.67, .13, .028, .032, .26, '#24201e', 'metal')
      f.box(s * .515, 1.85, .179, 1, 3.64, .031, '#531121')
      for (let i = 0; i < 10; i++)
        f.drum(s * (.074 + i * .106), 1.85, .238, .111, 3.64, .141, i % 2 ? '#831729' : '#9e162c')
    }
  }
  emblem(fixture(1.22, start, 0), 2.45)
  emblem(fixture(-w, 13.16, pi / 2), 2.46)
  emblem(fixture(-2.62, rear, pi), 2.63)
}

export function flemingLounge(k, dining) {
  const { w, d, box } = k
  shell(k)
  foosball(k, -4.96, 12.79, pi / 2)
  poolTable(k, -3.3, 18.64, '#a6192b')
  box(-1.851, .684, 18.64, .034, .136, .67, '#817e75', 'metal')
  box(-1.83, .684, 18.64, .019, .09, .452, '#171119')
  // Low media cabinet on the return next to the opening.
  k.solid(.63, d + .59, 2.29, .53, true, 0, 1.47)
  box(.63, .253, d + .59, 2.29, .506, .53, '#563622', 'wood')
  box(.63, .975, d + .53, 1.64, .94, .104, '#242020')
  box(.63, .98, d + .59, 1.56, .85, .026, '#201e23')
  for (const s of sides)
    box(.63 + s * 1.006, .923, d + .63, .245, .832, .29, '#221d1c')
  // Append seats to keep every existing multiplayer chair index stable.
  bench(k, .24, 18.71, 2.84, pi, '#a51b2e', 3)
  bench(k, 2.31, 16.54, 2.84, -pi / 2, '#9f1829', 3)

  return {
    ...dining,
    extent: [-w, -d, 2 * w, rear + d],
    blocksLabelRay: (from, to) => occludes(d, from, to),
    paint(c) {
      // Light boards end under the two openings in the lounge.
      for (let i = 0; i < 52; i++) {
        const z = d + .12 + i * .2
        c.fillStyle = ['#956647', '#966346', '#926346', '#906047'][i % 4]
        c.fillRect(-w, z, w * 2, .201)
        c.fillStyle = '#462b1660'
        c.fillRect(-w, z, 2 * w, .014)
        for (let x = -w + (i * 1.42) % 3.65; x < w; x += 3.67)
          c.fillRect(x, z, .012, .2)
      }
    },
    outside: (x, z) => Math.abs(x) > w - .35 || z < -d + .32 || z > rear - .32,
    leaveAt: ({ x, z }) => (z > d - .53 && z < d && Math.abs(x) < 1.2) ||
      (Math.abs(x) > w - .57 && Math.abs(z - (x < 0 ? exit : lawn)) < .93),
  }
}
