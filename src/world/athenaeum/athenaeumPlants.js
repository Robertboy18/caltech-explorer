// Ivy, fan palms, the small multi-trunk tree and the west garden pieces around
// the Athenaeum. Their places follow the 2010 and 2024 photographs; sizes are
// estimates.
import { IcosahedronGeometry, LatheGeometry, Vector2 } from 'three'
import { arcadeRamp } from './arcadeRamp'
import { arcadeRails } from './arcadeRails'
import { drum, hex } from './athenaeumShapes'
const { PI, atan2, cos, hypot, sin } = Math
const plaster = '#f1e7d1',
  trim = '#fcf3dc'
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
export function ivy(b, { pt }, u, bottom, top, width, detailed = false) {
  const half = (t) =>
    (width / 2) *
    (0.82 + 0.16 * sin(t * 9 + u) + 0.1 * sin(t * 23)) *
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
  // The north wing's returned column is seen close up: small hanging leaves
  // in two layers, with fine stems between them.
  if (detailed) {
    const height = top - bottom,
      hanging = (n) => -PI / 2 + (random(n) - 0.5) * 1.8,
      place = (i, count, spread) => {
        const t = (i + 0.5) / count,
          v = bottom + 0.1 + (height - 0.2) * t + 0.12 * (random(i * 13 + count) - 0.5),
          s = u + (random(i * 17 + count) * 2 - 1) * half(t) * spread
        return [
          s,
          Math.min(top - 0.1, Math.max(bottom + 0.1, v)),
          sin(v * 3.1 + s * 2.3) * sin(v * 1.3 - s * 4.1),
        ]
      }
    const point = (s, v, r, size, angle, reach) =>
      pt(s + size * reach * cos(angle), v + size * reach * sin(angle), r)
    // Back layer: darker single leaves that soften the core.
    for (let i = 0; i < 400; i++) {
      const [s, v] = place(i, 400, 1.02),
        r = 0.07 + 0.09 * random(i * 3 + 1),
        a = hanging(i * 7 + 2),
        size = 0.1 + 0.04 * random(i * 5),
        color = ['#395224', '#46632a', '#334a21'][i % 3]
      for (const [turn, reach] of [
        [0, 1.25],
        [2.3, 0.85],
        [-2.3, 0.85],
      ])
        b.vertex(...point(s, v, r, size, a + turn, reach), color)
    }
    // Stems wander upward in short, narrow lengths.
    for (let j = 0; j < 5; j++) {
      const along = (k) => {
        const t = (k / 8) * (0.93 - 0.05 * (j % 3))
        return [u + half(t) * ((j - 2) * 0.32 + 0.1 * sin(k * 2.1 + j * 1.7)), bottom + height * t]
      }
      for (let k = 0; k < 8; k++) {
        const [s, v] = along(k),
          [S, V] = along(k + 1),
          w = 0.012 - 0.0008 * k
        b.quad(
          pt(s - w, v, 0.18),
          pt(s + w, v, 0.18),
          pt(S + w, V, 0.18),
          pt(S - w, V, 0.18),
          '#4a3f2a',
        )
      }
    }
    // Front layer: folded leaves, bunched forward and lighter in patches.
    for (let i = 0; i < 330; i++) {
      const [s, v, patch] = place(i, 330, 0.98),
        r = 0.27 + 0.08 * patch + 0.04 * random(i * 19),
        a = hanging(i * 23 + 5),
        size = 0.08 + 0.04 * random(i * 29),
        color = (patch > 0 ? ['#56752f', '#668436', '#759244'] : ['#46632a', '#56752f', '#395224'])[
          i % 3
        ],
        tip = point(s, v, r + 0.025, size, a, 1),
        base = point(s, v, r - 0.015, size, a + PI, 0.6)
      for (const corner of [
        tip,
        point(s, v, r, size, a + 1.9, 0.65),
        base,
        tip,
        base,
        point(s, v, r - 0.025, size, a - 1.9, 0.65),
      ])
        b.vertex(...corner, color)
    }
    return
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
    for (const [turn, reach, lift] of [
      [0, 1.25, 0.08],
      [2.3, 0.85, 0],
      [-2.3, 0.85, -0.04],
    ])
      b.vertex(
        ...pt(
          s + size * reach * cos(a + turn),
          v + size * reach * sin(a + turn),
          r + lift * random(i * 11),
        ),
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

// B23 picks up the high centre at about 5.5 m above the survey datum.
// C30 shows a forked crown with pale pink patches. Keep the stems narrow
// where the brick walk turns, away from the ramp and hedge.
export function gardenTree(b, g) {
  const x = 300.38,
    z = 82.94,
    y = g(x, z)
  b.contacts?.circle(x, z, 0.35, y - 0.08, 2.1)
  const forks = crownStems.map(([dx, dz, h]) => {
    const fork = [x + dx, y + h, z + dz]
    stem(b, [x + dx * 0.45, y - 0.13, z + dz * 0.45], fork, 0.058, crownBark)
    return fork
  })
  crownLobes.forEach(([X, Y, Z, r, from], i) => {
    const hub = [X, Y - 0.12 * r, Z]
    stem(b, forks[from], hub, 0.036, crownBark, 0.18)
    crownLeaves(b, [X, Y, Z], r, i)
    crownSprays(b, [X, Y, Z], hub, r, i)
    if (i % 3 !== 1) crownBlossom(b, [X, Y, Z], r, i)
  })
}

const crownBark = '#84664c',
  crownBud = new IcosahedronGeometry(1, 0),
  // Fork of each stem: offset from the root and height above the ground.
  crownStems = [
    [-0.2, 0.06, 2.62],
    [-0.08, -0.2, 2.48],
    [0.2, -0.1, 2.42],
    [0.02, 0.22, 2.54],
  ],
  // Leafy lobes: centre, radius and the stem whose fork carries them.
  crownLobes = [
    [300, 4.86, 83.08, 0.95, 0],
    [298.95, 4.2, 83.35, 0.9, 0],
    [299.3, 4.42, 82.15, 0.9, 1],
    [300.55, 4.5, 82, 0.85, 2],
    [301, 3.95, 82.85, 0.66, 2],
    [300.65, 4.25, 84, 0.85, 3],
    [299.65, 3.8, 84.4, 0.68, 3],
    [298.65, 3.4, 82.35, 0.7, 0],
    [299.85, 3.65, 81.35, 0.65, 1],
    [301, 3.3, 81.45, 0.66, 2],
  ]

// A thin mat of separate leaves, flat in the middle and hanging at the rim.
function crownLeaves(b, [X, Y, Z], r, i) {
  for (let j = 0; j < 42; j++) {
    const n = i * 97 + j,
      q = 0.95 * Math.sqrt(j / 42) * (0.82 + 0.18 * random(n)),
      a = j * 2.4 + i + 0.8 * random(n + 11),
      turn = a + 1.6 * (random(n + 23) - 0.5),
      dip = 0.08 + 0.75 * q * q * (0.4 + 0.6 * random(n + 31)),
      size = 0.13 + 0.1 * random(n + 43),
      lift = 0.3 - 0.52 * q * q + 0.53 * (random(n + 57) - 0.5)
    // Diffuse colour at the ends of flowering shoots survives the
    // distance cut. Individual buds only show at arm's length.
    const blush = q > 0.58 && sin(a) * 0.7 - cos(a) * 0.4 > -0.12 && random(n + 89) < 0.37
    card(
      b,
      [X + q * r * cos(a), Y + r * lift, Z + q * r * sin(a)],
      [size * cos(turn) * cos(dip), -size * sin(dip), size * sin(turn) * cos(dip)],
      [size * 0.42 * sin(turn), size * 0.25 * (random(n + 71) - 0.5), -size * 0.42 * cos(turn)],
      blush
        ? ['#f19caf', '#cd638d', '#ffbed2'][i % 3]
        : ['#3f5a2c', '#4c6a35', '#35502a', '#5b783d'][j % 4],
    )
  }
}

// Overlapping cutout sprays, each on a twig from the end of the bough.
function crownSprays(b, [X, Y, Z], hub, r, i) {
  const count = i < 2 ? 5 : 4
  for (let k = 0; k < count; k++) {
    const n = i * 31 + k + 500,
      a = (2 * PI * k) / count + i * 1.3 + 0.7 * random(n),
      d = r * (0.32 + 0.18 * random(n + 5)),
      u = X + d * cos(a),
      v = Z + d * sin(a),
      low = Y - r * (0.22 + 0.18 * random(n + 13)),
      h = r * (0.5 + 0.25 * random(n + 17)),
      width = r * (0.78 + 0.22 * random(n + 23)),
      // shrubbery() turns a spray by 7x + 11z, so pick the sign that leans it out.
      out = sin(u * 7 + v * 11 + a) < 0 ? -1 : 1,
      droop = k % 2 ? out * (0.12 + 0.23 * random(n + 29)) : 0
    b.steps?.shrubs?.push([u, low, v, h, width, droop])
    const half = [u, low + 0.45 * h, v].map((m, c) => (m - hub[c]) / 2)
    card(
      b,
      hub.map((m, c) => m + half[c]),
      half,
      [0.014 * sin(a), 0, -0.014 * cos(a)],
      crownBark,
    )
  }
}

// Three small rose buds together near the rim, for close views only.
function crownBlossom(b, [X, Y, Z], r, i) {
  const a = i * 2.1 + random(i + 800),
    q = 0.6 + 0.3 * random(i + 820)
  b.fine(() => {
    for (let j = 0; j < 3; j++) {
      const turn = a + j * 2.2,
        size = 0.05 + 0.025 * random(i * 3 + j + 840)
      b.shape(
        crownBud,
        X + q * r * cos(a) + 0.07 * cos(turn),
        Y + r * (0.42 - 0.42 * q * q) + 0.04 * (j - 1),
        Z + q * r * sin(a) + 0.07 * sin(turn),
        size,
        size * 0.8,
        size * 1.1,
        ['#d8809b', '#e39bb0', '#c96a89'][j],
        turn,
      )
    }
  })
}

// Around the north wing's west corner: a low capped wall with an iron rail
// running west from the steps, and a clipped hedge and shrub against the wall.
function northCorner(b, ground) {
  const x = 304.05, z = 88.4, y = ground(x, z)
  b.box(x, y + 0.42, z, 5.7, 0.96, 0.3, plaster)
  b.box(x, y + 0.93, z, 5.82, 0.1, 0.42, trim)
  b.contacts?.box(x, z, 5.82, 0.36, 0, y - 0.1, y + 1)
  arcadeRamp(b)
  arcadeRails(b)

  const hedge = ground(301.25, 80.7)
  b.box(301.25, hedge + 0.93, 80.59, 0.89, 2.06, 9.18, '#3f5a2c')
  for (let i = 0; i < 13; i++)
    b.steps?.shrubs.push([301.2, hedge, 76.5 + i * 0.682, 2.05 + 0.15 * random(i), i===12 ? .91 : 1.1])
  // Small end sprays in front of the flat core stop short of the grip.
  for(const u of [300.98,301.5])for(let i=0;i<3;i++)
    b.steps?.shrubs.push([u,hedge-.085+i*.64,85.115,.85+.05*random(i),.475])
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
  fanPalm(b, ground, 327.2, 127.4, [[0.45, -0.6, 3.0], [0.65, 0.75, 2.2], [0.7, 0.1, 1.3]])
  smallTree(b, ground, 312.5, 117.0)
}
