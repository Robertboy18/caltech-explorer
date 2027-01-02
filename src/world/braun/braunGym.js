import * as T from 'three'
import { lightweight } from '../../engine/quality'
import { roomKit, painted, warmRoom } from '../../interiors/roomKit'
import { basket } from '../../rules/hoops'
import { court, gymPlan } from './braunCourt'
import { treads, treadPitch, firstTread, treadRise } from './braunSteps'
import {
  maple,
  ceilingTiles,
  scoreboard,
  wallClock,
  wordmark,
  conference,
  beaver,
  torch,
  flag,
  championship,
  exitLight,
  teamPosters,
  wallWash,
} from './braunFinish'

const { PI, sin, cos, hypot, atan2 } = Math
const { halfWidth: W, halfDepth: D, center: C, front, doorX, opening, bankWidth, banks } = court
const ink = 0x211f24,
  iron = 0x202b3b,
  ivory = 0xeee4cb

function doors(frame, x, sign, glazed = false) {
  const { box, panel } = frame
  // The pair below the auxiliary board looks into the lobby. On the other
  // side, below the wall clock, orange surrounds narrow the vision lights.
  const lobby = glazed && x < 0
  const orange = 0xc95934
  box(x, 1.075, 0.022, opening, 2.17, 0.068, ink)
  for (const s of [-1, 1]) {
    const u = x + s * 0.452
    box(u, 1.045, 0.064, 0.881, 2.058, 0.044, lobby ? 0x404045 : orange)
    if (glazed) {
      box(u, 1.486, .102, .728, .88, .024, 0x75918e)
      if (lobby) {
        box(u, .691, .102, .728, .54, .024, 0x4c5f60)
        box(u, 1.708, .119, .709, .067, .01, 0xabbab0)
      } else {
        for (const side of [-1, 1]) {
          box(u + side * .245, 1.486, .105, .27, .914, .044, orange)
          box(u, 1.486 + side * .302, .105, .22, .31, .044, orange)
        }
      }
      box(u, .215, .102, .728, .286, .024, 0xb6b3a7)
    } else box(u, 0.212, 0.108, 0.878, 0.226, 0.016, 0x874334)
    box(u, 1.013, 0.126, 0.848, 0.086, 0.073, 0x3f332e, 'metal')
    box(u - s * 0.229, 1.891, 0.12, 0.314, 0.071, 0.038, 0x4c4442, 'metal')
  }
  box(x, 2.386, 0.058, 0.567, 0.237, 0.151, 0x4c5651)
  panel(x, 2.386, 0.137, 0.527, 0.213, sign)
}

// The BEAVERS end looks up at the cardio equipment. The lower lights
// are shorter than the upper ones. Only model silhouettes visible through
// the glass, in the existing wall and backboard batches.
function gallery({ box }, u) {
  box(u, 5.375, 0.037, 4.21, 2.106, 0.066, u < 0 ? 0x455568 : 0x586c80)
  box(u, 5.012, 0.081, 4.08, 0.044, 0.016, iron)
  for (let i = -3; i <= 3; i++) box(u + i * 0.51, 4.68, 0.081, 0.026, 0.62, 0.016, iron)
  // Consoles and handrails stand out against the lighter rear wall.
  for (const j of u < 0 ? [-1.48, -0.57, 0.65, 1.43] : [-1.43, -.22, 1.27]) {
    const x = u + j
    if (u < 0) box(x, 4.493, .104, .716, .119, .028, 0xc95427)
    box(x, 4.947, 0.104, 0.105, 1.16, 0.023, ink)
    box(x, 5.581, 0.104, 0.478, 0.296, 0.033, 0x1e232b)
    box(x, 5.293, 0.104, 0.724, 0.065, 0.027, ink)
    for (const s of [-1, 1])
      box(x + s * .306, 5.118, .104, .04, .37, .022, ink, 'matte', 0, 0, -s * .19)
  }
  for (const j of [-1.17, 1.29])
    box(u + j, 6.074, 0.092, 0.356, 0.04, 0.028, 0xa3b2bf)
  box(u, 5.375, 0.131, 4.12, 2.016, 0.012, 0xa2b7cc, 'glass')
  for (const j of [-2, -1, 0, 1, 2])
    box(u + j * 1.03, 5.375, 0.145, Math.abs(j) === 2 ? 0.09 : 0.049, 2.106, 0.066, ink)
  for (const y of [4.363, 5.12, 6.387]) box(u, y, 0.153, 4.21, 0.077, 0.069, ink)
}

function ends(kit, sign, badge, emblem) {
  const endWash = wallWash(W * 2, 6)
  const display = scoreboard(kit, badge, emblem)
  for (const near of [false, true]) {
    const z = C + (near ? D : -D),
      yaw = near ? PI : 0
    const f = kit.fixture(0, z, yaw)
    const { box, panel } = f
    panel(0, 5, 0, W * 2, 10, endWash)
    // Black pads in discrete sections under each basket.
    for (let j = -5; j <= 5; j++)
      box(j * 0.65, 0.923, 0.101, 0.644, 1.832, 0.186, j % 2 ? 0x181419 : 0x1c181c)
    panel(-2.473, 1, 0.207, 1.808, 1.49, badge)
    panel(
      0.858,
      1.29,
      0.207,
      4.441,
      0.877,
      wordmark(near ? 'BEAVERS' : 'CALTECH', '#ce552e', '#151216'),
    )
    for (const s of [-1, 1]) {
      doors(f, s * doorX, sign, near)
      box(s * doorX + 1.643, 1.009, 0.119, 0.17, 0.59, 0.212, 0x9c291d)
      box(s * doorX + 1.643, 1.051, 0.232, 0.135, 0.121, 0.015, 0xc0b9a4)
    }
    if (near) {
      for (const u of [-4.792, 4.792]) gallery(f, u)
      // Four paired grilles in the Athletics gallery. The two over the
      // windows are wider than the pair at the exits. No central grille.
      for (const s of [-1, 1]) {
        for (const [u, width] of [[s * doorX, 1.46], [s * 5.21, 2.19]]) {
          box(u, 7.426, .041, width, .56, .1, 0x433934)
          for (let j = -1; j <= 1; j++)
            box(u, 7.426 + j * .137, .096, width - .02, .024, .02, 0x574b40)
          box(u, 7.426, .106, .036, .559, .036, 0x8a7a66)
        }
      }
      box(-10.97, 4.391, 0.093, 3.36, 1.971, 0.17, ink)
      panel(-10.97, 4.391, 0.185, 3.29, 1.87, display.auxiliary)
    } else {
      panel(-10.83, 5.226, 0.02, 4.724, 3.972, conference())
      box(-5.16, 4.486, 0.111, 5.309, 3.16, 0.232, ink)
      panel(-5.16, 4.486, .24, 5.23, 3.1, display.primary)
      box(10.423, 7.148, 0.091, 2.216, 0.035, 0.047, iron)
      panel(10.423, 5.56, 0.106, 1.708, 3.122, flag())
    }
    kit.contact(0, z, 7.28, 0.5, 0.32)
  }
  return display.update
}

// Canvas sizes follow each board's proportions so letters stay unstretched.
function sciacBoard() {
  return painted(320, 128, (c, w, h) => {
    c.fillStyle = '#ebe8df'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1f3357'
    c.fillRect(8, 14, 304, 89)
    c.textAlign = 'center'
    c.font = 'bold italic 76px Arial'
    c.fillStyle = '#f5efe1'
    c.fillText('SCIAC', 160, 86)
    c.fillStyle = '#1f3357'
    c.fillRect(24, 110, 272, 5)
  })
}

function divisionBoard() {
  return painted(256, 282, (c, w, h) => {
    c.fillStyle = '#141a26'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1f5a96'
    c.fillRect(14, 14, 228, 164)
    c.fillStyle = '#f1ede1'
    c.textAlign = 'center'
    c.font = 'bold 68px Arial'
    c.fillText('NCAA', 128, 121)
    c.font = 'bold 40px Arial'
    c.fillText('Division III', 128, 242)
  })
}

function sides(kit, signTexture, badge, emblem) {
  const wash = wallWash(D * 2, 7)
  for (const sign of [-1, 1]) {
    const f = kit.fixture(W * sign, C, (-sign * PI) / 2)
    const { panel, box } = f
    panel(0, 5, 0, 2 * D, 10, wash)
    for (let i = -3; i <= 3; i++) {
      box(i * 4.873, 4.568, 0.018, 0.163, 8.918, 0.031, 0xe4dccb)
      box(i * 4.873, 2.675, 0.055, 0.168, 0.205, 0.025, ink)
    }
    if (sign < 0) {
      panel(0, 5.894, 0.081, 4.65, 1.238, wordmark('CALTECH', '#ab4326', '#281b19'))
      panel(0, 4.032, 0.078, 2.216, 2.216, emblem)
      for (let k = 0; k < 2; k++)
        panel(-3.87 - k * 1.136, 5.722, 0.081, 1.027, 1.623, championship(1 - k))
      for (let k = 0; k < 3; k++)
        panel(-12.443 - k * 1.342, 1.433, 0.065, 1.045, 1.738, championship(2 + k))
      const banner = painted(203, 320, (c, w, h) => {
        c.fillStyle = '#a36736'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#341d15'
        c.font = 'bold 39px serif'
        c.textAlign = 'center'
        c.fillText('NCAA', 101, 119)
        c.font = 'bold 71px serif'
        c.fillText('DIII', 101, 216)
      })
      panel(3.394, 5.809, 0.066, 0.869, 1.619, banner)
    } else {
      panel(0, 5.002, 0.089, 2.113, 1.811, badge)
      const banners = teamPosters()
      for (const k of [-1, 1]) {
        panel(6.421 * k, 3.713, 0.09, 5.432, 1.051, banners)
        // From the court, SCIAC is the wide light board on the left and
        // NCAA the near-square dark one on the right.
        if (k < 0) panel(-1.754, 3.681, 0.081, 1.05, 0.42, sciacBoard())
        else panel(1.754, 3.681, 0.081, 1, 1.1, divisionBoard())
        doors(f, court.sideDoor * k, signTexture)
        box(k * 14.761, 3.363, 0.271, 3.87, 1.136, 0.835, ivory)
        box(k * 14.761, 4.191, 0.468, 3.87, 0.683, 1.294, ivory, 'matte', 0, 0.617)
      }
    }
  }
}

// Thin transverse steel members, basket hangers and net strands share
// the same batches as the wall and bleacher fittings.
function beam({ box }, a, b, w, h = w, tint = iron) {
  const [x, y, z] = a,
    dx = b[0] - x,
    dy = b[1] - y,
    dz = b[2] - z
  box(
    x + dx / 2,
    y + dy / 2,
    z + dz / 2,
    w,
    h,
    hypot(dx, dy, dz),
    tint,
    'matte',
    atan2(dx, dz),
    -atan2(dy, hypot(dx, dz)),
  )
}
const eave = 8.546,
  rise = 1.31,
  chord = 7.313
function top(x) {
  return eave + rise * (1 - Math.abs(x) / W)
}

function rafters(kit) {
  const { box, drum } = kit
  const glow = new T.Color(6.9, 7.1, 7.5)
  const a = atan2(rise, W),
    len = hypot(rise, W)
  const ceiling = ceilingTiles(kit, 2 * D, len)
  for (const s of [-1, 1]) {
    // One slope per side with a continuous acoustic tile pattern.
    kit.panel(
      (s * W) / 2,
      eave + rise / 2,
      C,
      2 * D + 0.03,
      len + 0.03,
      ceiling,
      (-s * PI) / 2,
      PI / 2 - a,
    )
    const u = s * W * 0.424
    drum(u, top(u) - 0.36, C, 0.668, 2 * D, 0.668, 0xdfd3bc, 'matte', 0, PI / 2)
    for (let i = -8; i <= 8; i++) {
      const z = C + i * 2.034
      drum(u, top(u) - 0.36, z, 0.698, 0.038, 0.698, 0xbaad94, 'matte', 0, PI / 2)
      if (i % 2 === 0) box(u, top(u) - 0.677, z + 0.98, 0.264, 0.064, 0.462, 0x79695c)
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = C + (i - 2.5) * 5.531
    box(0, chord, z, 2 * W, 0.105, 0.126, iron)
    for (const s of [-1, 1]) {
      box((s * W) / 2, eave + rise / 2 - 0.159, z, len, 0.217, 0.845, iron, 'matte', 0, 0, -a * s)
      for (let k = 0; k < 6; k++) {
        const x = (s * k * W) / 6,
          n = x + (s * W) / 6
        const high = top(x) - 0.25,
          next = top(n) - 0.25
        if (s === 1 || k) box(x, (chord + high) / 2, z, 0.063, high - chord, 0.081, iron)
        beam(kit, [x, k % 2 ? chord : high, z], [n, k % 2 ? next : chord, z], 0.065, 0.069)
      }
      box(s * (W - 0.071), 7.923, z, 0.142, 1.37, 0.24, iron)
    }
  }
  for (const x of [-6.459, -2.032, 2.032, 6.459]) {
    box(x, chord - 0.088, C, 0.071, 0.09, 27.755, iron)
    for (let i = -2; i <= 2; i++)
      beam(
        kit,
        [x, chord, C + (i - 0.5) * 5.531],
        [x + 0.13, top(x) - 0.346, C + (i + 0.5) * 5.531],
        0.023,
      )
  }
  for (let i = -3; i <= 3; i++)
    for (let j = -2; j <= 2; j++) {
      const x = j * 5.439,
        z = C + i * 4.723
      const y = 7.817 + 0.103 * (2 - Math.abs(j))
      drum(x, (top(x) + y) / 2, z, 0.022, top(x) - y, 0.022, ink)
      drum(x, y + 0.12, z, 0.274, 0.19, 0.274, 0xa49683)
      drum(x, y, z, 0.45, 0.12, 0.45, ivory, 'metal')
      drum(x, y - 0.064, z, 0.42, 0.045, 0.42, glow, 'light')
    }
}

function stands(kit) {
  const { box, contact } = kit
  // Folded home side. The dark rails nest together behind the first few rows.
  for (const mid of banks) {
    const depth = bankWidth - 0.21,
      x = -W + 0.484
    contact(x, mid, 1.298, depth, 0.48)
    box(x, 0.708, mid, 1.04, 1.41, depth, 0x333138)
    for (let j = 0; j < 7; j++) {
      box(x + 0.476 - 0.044 * j, 0.234 + j * 0.198, mid, 0.328, 0.176, depth - 0.02, 0x15161b)
      box(x + 0.486 - 0.044 * j, 0.129 + j * 0.198, mid, 0.333, 0.035, depth - 0.042, 0x545257)
    }
    for (const s of [-1, 1]) {
      const z = mid + s * (depth / 2 + 0.052)
      // Stair treads stack flat against the folded banks.
      const aisle = mid + s * (depth / 2 + 0.305)
      box(x, 0.698, aisle, 0.948, 1.381, 0.549, 0x494647)
      for (let j = 0; j < 7; j++) {
        const u = x + 0.5 - 0.044 * j,
          y = 0.127 + j * 0.198
        box(u, y + 0.086, aisle, 0.337, 0.164, 0.562, 0x8b8886)
        box(u + 0.162, y + 0.021, aisle, 0.039, 0.033, 0.578, 0xbeb9b2)
      }
      for (let j = 0; j < 7; j++) {
        const u = x + 0.548 - 0.154 * j
        box(u, 0.858, z, 0.157, 0.028, 0.102, 0x988c80)
        box(u, 1.82, z, 0.044, 1.214, 0.041, ink)
        box(u, 2.426, z + 0.074 * s, 0.045, 0.048, 0.176, ink)
        beam(kit, [u, 2.42, z + s * 0.15], [u + 0.46, 1.319, z + s * 0.15], 0.04)
      }
    }
  }
  // Open spectator side. Straight aisle stairs separate the three banks.
  const pitch = treadPitch
  for (const [i, mid] of banks.entries()) {
    contact((front + W) / 2, mid, W - front, bankWidth, 0.56)
    for (let j = 0; j < treads; j++) {
      const x = front + pitch * (j + 0.5),
        y = firstTread + .168 + j * treadRise
      box(x, y * 0.5 - 0.032, mid, pitch + 0.003, y - 0.045, bankWidth, 0x3e3b3c)
      box(x, y - 0.025, mid, pitch + 0.017, 0.058, bankWidth, 0x807771)
      box(x - 0.089, y + 0.014, mid, 0.357, 0.059, bankWidth, 0x27292b)
      box(x - 0.273, y - 0.042, mid, 0.033, 0.058, bankWidth, 0xd1c9bc)
      if (!j) box(x - 0.258, 0.131, mid, 0.039, 0.206, bankWidth, 0xa66d3e)
      for (const s of [-1, 1])
        box(x, y - 0.068, mid + (s * bankWidth) / 2, pitch, 0.246, 0.042, 0x867769)
      if (i < 2) {
        const z = mid + court.bankPitch / 2
        box(x, (y - 0.168) / 2, z, pitch + 0.008, y - 0.168, court.bankPitch - bankWidth, 0x746c65)
        box(x - 0.196, y - 0.163, z, 0.14, 0.021, court.bankPitch - bankWidth, ivory)
      }
    }
  }
  const { x: u, z, width, depth } = court.rack
  box(u, 0.103, z, width, 0.179, depth, ink)
  for (const side of [-1, 1]) {
    box(u, 0.79, z + side * (depth / 2 - 0.021), width, 1.38, 0.042, ink)
    for (let j = 0; j < 4; j++) box(u + side * 0.452, 0.188 + j * 0.36, z, 0.04, 0.048, 2.869, ink)
  }
  for (let row = 0; row < 4; row++)
    for (let i = -4; i <= 4; i++)
      kit.oval(u + 0.321, 0.33 + row * 0.351, z + i * 0.303, 0.249, 0.249, 0.249, 0x9b4724)
  contact(u, z, 1.193, 3, 0.41)
}

function baskets(kit) {
  const rim = new T.InstancedMesh(
    new T.TorusGeometry(basket.radius, basket.wire, 6, 30),
    new T.MeshPhongMaterial({ color: 0xe6531c }),
    court.rims.length,
  )
  rim.name = 'Braun · six rims'
  kit.scene.add(rim)
  const y = court.rimHeight
  const cords = roomKit(1),
    net = new T.Group()
  net.name = 'Braun · practice net'
  net.position.y = y
  kit.scene.add(net)
  for (const [index, { x, z, yaw }] of court.rims.entries()) {
    rim.setMatrixAt(index, new T.Matrix4().makeRotationX(-PI / 2).setPosition(x, y, z))
    const frame = kit.fixture(x, z, yaw),
      { box, drum } = frame
    const steel = 0x242226,
      white = 0xedece6
    // A folding structure hung from the lowest chords leaves the baseline clear.
    drum(0, 5.389, -0.692, 0.133, 4.253, 0.133, steel)
    box(0, 3.313, -0.494, 0.214, 0.206, 0.38, iron)
    for (const s of [-1, 1]) {
      beam(frame, [0, 5.044, -0.69], [s * 1.49, 7.365, -0.69], 0.054)
      beam(frame, [0, 5.711, -0.69], [s * 1.438, 7.274, 0.91], 0.041)
      beam(frame, [s * 1.492, 7.326, -1.91], [s * 1.492, 7.326, 1.901], 0.089)
    }
    box(0, 7.339, -0.69, 3.304, 0.112, 0.118, iron)
    box(0, 7.392, -0.69, 0.278, 0.29, 0.241, iron)
    if (index >= 2) {
      // Cross brace meets the nearest transverse truss just off the mast.
      const joint = (z < C ? 1 : -1) * (C - 1.5 * 5.531 - 4.12)
      box(-joint / Math.sin(yaw), 7.329, -0.69, 0.243, 0.21, 0.269, steel)
    }
    beam(frame, [0, 3.41, -0.69], [0, 7.292, -2.743], 0.015)
    if (index < 2) {
      box(0, 5.25, -0.577, 0.829, 0.78, 0.184, ink)
      box(0, 5.257, -0.724, 0.881, 0.034, 0.148, steel)
    }
    box(0, 3.277, -basket.glass, 1.8288, 1.067, 0.022, 0xbbd3d8, 'glass')
    for (const s of [-1, 1]) {
      box(0.912 * s, 3.277, -0.385, 0.042, 1.116, 0.055, iron)
      box(0, 3.277 + s * 0.533, -0.385, 1.863, 0.042, 0.066, iron)
      box(0.276 * s, y + 0.224, -0.358, 0.048, 0.46, 0.008, white, 'light')
      box(0, y + 0.224 + s * 0.203, -0.358, 0.597, 0.048, 0.008, white, 'light')
    }
    box(0, 2.761, -0.386, 1.874, 0.093, 0.101, ink)
    box(0, y - 0.029, -0.311, 0.19, 0.058, 0.168, 0xd85526, 'metal')
    for (const side of [-1, 1]) {
      beam(
        frame,
        [side * 0.063, y - 0.106, -0.352],
        [side * 0.064, y - 0.019, -0.231],
        0.021,
        0.017,
        0xc75124,
      )
      box(side * 0.064, y - 0.108, -0.352, 0.034, 0.033, 0.009, steel, 'metal')
    }
    // Alternating knots on shrinking rings make an open diamond mesh.
    function knot(i, row) {
      const a = ((i + row * 0.5) * PI) / 6,
        r = [0.231, 0.195, 0.162, 0.145, 0.139, 0.136][row]
      return [r * cos(a), (index ? y : 0) - 0.013 - row * 0.082, r * sin(a)]
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 5; j++)
        for (const k of [0, -1])
          beam(index ? frame : cords, knot(i, j), knot(i + k, j + 1), 0.005, 0.005, white)
  }
  cords.finish(net)
  // The open end stretches around a made shot, then swings back once
  // the ball has fully cleared it. The knots at the rim remain anchored.
  return (swish, height) => {
    const down = swish ? Math.max(0, y - height) : 0
    const pull = Math.min(1, down / 0.45) * Math.max(0, 1 - Math.abs(down - 0.45) / 0.53)
    const released = Math.max(0, Math.min(1, (down - 0.64) / 0.79))
    net.scale.y = 1 + 0.125 * pull
    net.rotation.x = 0.166 * sin(2 * PI * released) * (1 - released)
  }
}

function basketball(scene) {
  const ball = new T.Group()
  const leather = new T.MeshPhongMaterial({ color: 0xd66023, specular: 0x482614, shininess: 12 })
  ball.add(new T.Mesh(new T.SphereGeometry(basket.ball - 0.001, 32, 24), leather))
  const seam = new T.MeshLambertMaterial({ color: 0x2c1c16 })
  const circle = new T.TorusGeometry(0.1203, 0.0027, 5, 48)
  for (const angle of [0, PI / 2, PI * 0.235, -PI * 0.235]) {
    const ring = new T.Mesh(circle, seam)
    ring.rotation.set(angle === PI / 2 ? angle : 0, angle === PI / 2 ? 0 : angle, 0)
    ball.add(ring)
  }
  ball.rotation.y = 0.516
  const spot = painted(96, 96, (ctx, w, h) => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 47)
    g.addColorStop(0, '#341903')
    g.addColorStop(1, '#42190800')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -PI / 2
  scene.add(ball, shadow)
  function shade() {
    const { x, y, z } = ball.position
    const d = 0.279 + 0.178 * y
    shadow.position.set(x, 0.004, z)
    shadow.scale.set(d, d, 1)
    shadow.material.opacity = 0.82 / (1 + Math.max(0, y) * 1.57)
  }
  return { ball, shade }
}

export function gym() {
  const kit = roomKit(315)
  const { scene } = kit
  const cam = new T.PerspectiveCamera(63, 1, 0.038, 71)
  scene.background = new T.Color(0x292422)
  const sky = new T.HemisphereLight(0xfff5e8, 0xf9dcc0, 2.185)
  const key = new T.DirectionalLight(0xfff4de, 1.25)
  key.position.set(-5, 14, 3)
  scene.add(sky, key)
  const sign = exitLight(),
    badge = beaver(),
    emblem = torch()
  const display = ends(kit, sign, badge, emblem)
  const clock = wallClock(kit)
  sides(kit, sign, badge, emblem)
  rafters(kit)
  stands(kit)
  const net = baskets(kit)
  kit.finish()
  const floor = maple(kit)
  const { ball, shade } = basketball(scene)
  function prepare(level, points, count, swish) {
    // A spectator entering mid-shot sees the same ball, net and score clocks.
    if (count === undefined && this?.practice) {
      points = this.practice.points
      count = this.practice.count
      swish = this.practice.ball?.swish
    }
    display(points, count)
    if (count === undefined) {
      ball.position.set(0.86, basket.ball, 6)
      ball.rotation.x = 0
    }
    shade()
    net(swish, ball.position.y)
    floor.dry.visible = lightweight(level)
    floor.mirror.visible = !floor.dry.visible
  }
  prepare('high')
  const warm = (renderer) => warmRoom(renderer, scene, cam, floor.mirror)
  return { ...gymPlan(), scene, cam, ball, clock, prepare, warm, dispose: kit.dispose }
}
