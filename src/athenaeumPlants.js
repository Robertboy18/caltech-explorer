// Ivy, fan palms, the small multi-trunk tree and the west garden pieces around
// the Athenaeum. Their places follow the 2010 and 2024 photographs; sizes are
// estimates.
import { IcosahedronGeometry, LatheGeometry, Vector2 } from 'three'
import { drum, hex } from './athenaeumShapes'
const { PI, atan2, cos, hypot, sin } = Math
const plaster = '#f1e7d1',
  trim = '#fcf3dc',
  iron = '#272f2c'
const clump = new IcosahedronGeometry(1, 1),
  // Oil jar profile: unit belly radius and unit height.
  oilJar = new LatheGeometry(
    [[0.55, 0], [0.85, 0.23], [1, 0.53], [0.9, 0.77], [0.52, 0.9], [0.66, 1]]
      .map(([r, h]) => new Vector2(r, h)), 8)

const random = (n) => {
  const s = sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

// A pointed leaf card: tip to tip along [ax, ay, az], wide along [bx, by, bz].
function card(b, [x, y, z], [ax, ay, az], [bx, by, bz], color) {
  b.quad(
    [x + ax, y + ay, z + az],
    [x + bx, y + by, z + bz],
    [x - ax, y - ay, z - az],
    [x - bx, y - by, z - bz],
    color,
  )
}

// A climbing column on a wall plane: a dark core with loose leaves over it.
export function ivy(b, { pt }, u, bottom, top, width) {
  const half = (t) =>
    (width / 2) * (0.82 + 0.16 * sin(t * 9 + u) + 0.1 * sin(t * 23)) *
    (t > 0.88 ? 1 - (t - 0.88) * 4 : 1)
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      c = (i + 1) / 12,
      V = bottom + (top - bottom) * a,
      W = bottom + (top - bottom) * c
    b.quad(
      pt(u - half(a) * 0.8, V, 0.05),
      pt(u + half(a) * 0.8, V, 0.05),
      pt(u + half(c) * 0.8, W, 0.05),
      pt(u - half(c) * 0.8, W, 0.05),
      '#2c401d',
    )
  }
  const count = Math.round((top - bottom) * width * 40)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      v = bottom + (top - bottom) * t + 0.16 * (random(i * 13) - 0.5),
      s = u + (random(i + u) * 2 - 1) * half(t) * 1.08,
      r = 0.07 + 0.27 * random(i * 3 + 1),
      a = random(i * 7 + 2) * PI * 2,
      size = 0.13 + 0.08 * random(i * 5),
      color = ['#46632a', '#56752f', '#395224', '#668436'][i % 4]
    // One pointed leaf: a tip and two shoulders, tilted out of the wall.
    for (const [turn, reach, lift] of [[0, 1.25, 0.08], [2.3, 0.85, 0], [-2.3, 0.85, -0.04]])
      b.vertex(
        ...pt(s + size * reach * cos(a + turn), v + size * reach * sin(a + turn), r + lift * random(i * 11)),
        color,
      )
  }
}

// Slender stem from a to c, two short straight lengths with a soft bend.
function stem(b, a, c, r, color, bend = 0.12) {
  const mid = a.map((n, i) => (n + c[i]) / 2)
  mid[0] += (a[0] - c[0]) * bend
  mid[2] += (a[2] - c[2]) * bend
  for (const [p, q] of [[a, mid], [mid, c]]) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      run = hypot(dx, dz)
    b.shape(hex, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2,
      r, hypot(run, dy) + 0.04, r, color, atan2(dx, dz), 0, atan2(run, dy))
  }
}

// Mediterranean fan palm: several leaning trunks, each with a head of fans.
function fanPalm(b, ground, x, z, trunks) {
  const y = ground(x, z)
  for (const [dx, dz, h] of trunks) {
    const root = [x + dx * 0.18, y - 0.1, z + dz * 0.18],
      head = [x + dx, y + h, z + dz]
    stem(b, root, head, 0.095, '#685440', -0.16)
    b.contacts?.circle((root[0] + head[0]) / 2, (root[2] + head[2]) / 2, 0.13, y - 0.1, y + h)
    for (let i = 0; i < 12; i++) {
      const turn = i * 2.4 + dx,
        rise = [1.05, 0.55, 0.05, -0.4][i % 4],
        out = [cos(turn) * cos(rise), sin(rise), sin(turn) * cos(rise)],
        side = [-sin(turn), 0, cos(turn)],
        color = ['#718f3f', '#5d7a34', '#84994c'][i % 3]
      const hub = head.map((n, k) => n + out[k] * 0.55)
      card(b, head.map((n, k) => (n + hub[k]) / 2),
        out.map((n) => n * 0.3), side.map((n) => n * 0.035), '#6d7a3a')
      for (let j = -2; j <= 2; j++) {
        const c = cos(j * 0.48),
          s = sin(j * 0.48),
          leaf = out.map((n, k) => (n * c + side[k] * s) * (0.66 - 0.055 * Math.abs(j)))
        leaf[1] -= 0.11
        const wide = out.map((n, k) => (side[k] * c - n * s) * 0.16)
        card(b, hub.map((n, k) => n + leaf[k]), leaf, wide, color)
      }
    }
  }
}

function smallTree(b, ground, x, z) {
  const y = ground(x, z)
  for (const [dx, dz, h] of [[-0.7, 0.1, 4.4], [0.45, -0.2, 5.0], [0.2, 0.45, 3.7]]) {
    stem(b, [x, y - 0.1, z], [x + dx, y + h, z + dz], 0.07, '#75654c', -0.2)
    // Narrow leaves gathered round the stem tip, so it reads as one crown.
    for (let i = 0; i < 90; i++) {
      const n = i + dx * 100,
        a = random(n) * PI * 2,
        lift = random(n + 19) * 2 - 1,
        d = 0.66 * Math.sqrt(random(n + 7)),
        turn = random(n + 31) * PI * 2
      card(b,
        [x + dx + d * cos(a), y + h + lift * 0.5, z + dz + d * sin(a)],
        [0.22 * cos(turn), 0.12 * (random(n + 2) - 0.5), 0.22 * sin(turn)],
        [-0.05 * sin(turn), 0.09, 0.05 * cos(turn)],
        ['#809248', '#97a65a', '#6b8140'][i % 3])
    }
  }
  b.contacts?.circle(x, z, 0.16, y - 0.1, y + 2)
}

// The terracotta jar and its fan palm at the foot of the west steps.
function jar(b, ground, x, z) {
  const y = ground(x, z)
  b.shape(oilJar, x, y, z, 0.65, 1.5, 0.65, '#a9603f')
  b.shape(drum, x, y + 1.42, z, 0.38, 0.06, 0.38, '#4a3a28')
  b.contacts?.circle(x, z, 0.66, y - 0.1, y + 1.5)
  fanPalm(b, ground, x, z, [[0.05, 0.05, 2.8]])
}

// Around the north wing's west corner: a low capped wall with an iron rail
// running west from the steps, and a clipped hedge and shrub against the wall.
function northCorner(b, ground) {
  const x = 304.05, z = 88.4, y = ground(x, z)
  b.box(x, y + 0.42, z, 5.7, 0.96, 0.3, plaster)
  b.box(x, y + 0.93, z, 5.82, 0.1, 0.42, trim)
  b.contacts?.box(x, z, 5.82, 0.36, 0, y - 0.1, y + 1)
  b.box(305.2, y + 1.2, 88.1, 3.4, 0.05, 0.05, iron)
  for (let i = 0; i < 4; i++)
    b.box(303.55 + i * 1.1, y + 0.6, 88.1, 0.05, 1.2, 0.05, iron)

  const hedge = ground(301.25, 80.7)
  b.box(301.25, hedge + 0.95, 80.7, 0.9, 2.1, 9.4, '#3f5a2c')
  for (let i = 0; i < 13; i++)
    b.steps?.shrubs.push([301.2, hedge, 76.5 + i * 0.7, 2.05 + 0.15 * random(i), 1.1])
  b.contacts?.box(301.25, 80.7, 0.9, 9.4, 0, hedge - 0.1, hedge + 2)
  // A rounded shrub stands above the hedge against the wall.
  b.shape(clump, 301.9, hedge + 2.1, 79.8, 0.7, 1.05, 0.85, '#3f5a2c', 0.4)
  for (const [dz, up, size] of [[-0.45, 1.55, 1.2], [0.4, 1.7, 1.15], [0, 2.1, 1.05]])
    b.steps?.shrubs.push([301.85, hedge + up, 79.8 + dz, 1.3, size])
}

export function athenaeumGarden(b, ground) {
  jar(b, ground, 305.6, 99.2)
  northCorner(b, ground)
  // In front of the porch's west bay, clear of the south arch.
  fanPalm(b, ground, 314.2, 117.9, [[-0.95, -0.3, 3.1], [0.1, 0.65, 2.3], [0.7, -0.55, 3.7]])
  // Wrapping the south-east corner, where the 2024 photograph shows a fuller mass.
  // Each clump has one low head that fills the space under the taller ones.
  fanPalm(b, ground, 326.7, 128.4,
    [[-0.3, 0.35, 2.3], [0.95, 0.5, 3.1], [0.65, -0.75, 2.7], [0.3, 0.6, 1.3]])
  fanPalm(b, ground, 327.2, 124.6, [[0.45, -0.6, 3.0], [0.65, 0.75, 2.2], [0.7, 0.1, 1.3]])
  smallTree(b, ground, 312.5, 117.0)
}
