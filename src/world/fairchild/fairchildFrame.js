import { Box3, Vector3 } from 'three'
import { painted } from '../../interiors/roomKit'
import { board, display } from './fairchildStudy'
import { lowerEnvelope, lowerAisles } from './fairchildBasement'
import { libraryWindows, planPoint } from './fairchildPlan'

const pi = Math.PI,
  wall = '#e8e0d2',
  trim = '#b39f88',
  sash = '#3a4244',
  oak = '#ad704b'
const sides = [-1, 1]

// Draw the envelope from the north-up plans, including on the legacy
// south-facing reading level. Panes and solids follow the same transform.
export function onPlan(k, level) {
  function at(x, z, yaw = 0) {
    const [u, v] = planPoint(level, x, z)
    return k.fixture(u, v, level === 3 ? yaw + pi : yaw)
  }
  const box = at(0, 0).box,
    solid = at(0, 0).solid
  const panes = []
  const labels = new Map()
  function sign(f, text, u, y, v, w = 0.85, h = 0.21, color = '#363b38') {
    const key = text + color
    if (!labels.has(key))
      labels.set(
        key,
        painted(384, 84, (c, width, height) => {
          c.fillStyle = color
          c.fillRect(0, 0, width, height)
          c.fillStyle = '#fff8df'
          c.textAlign = 'center'
          c.font = '600 50px sans-serif'
          c.fillText(text, width / 2, 60, width - 24)
        }),
      )
    f.panel(u, y, v, w, h, labels.get(key))
  }
  function aperture(x, z, w, sill, top) {
    const [u, v] = planPoint(level, x, z)
    panes.push(
      new Box3(new Vector3(u - 0.15, sill, v - w / 2), new Vector3(u + 0.15, top, v + w / 2)),
    )
  }
  return { level, at, box, solid, sign, aperture, panes }
}

function glazing(frame, s, { z, width: w, columns, door }, h) {
  const { level, at, sign, aperture } = frame
  const f = at(7.48 * s, z, (-s * pi) / 2)
  const sill = door ? 0 : 0.79
  const top = door ? 3.09 : level === 3 ? 2.62 : 2.7
  aperture(7.48 * s, z, w, sill, top)
  if (sill) {
    f.box(0, sill / 2, 0, w, sill, 0.2, wall)
    f.box(0, sill, 0.093, w + 0.1, 0.065, 0.32, trim)
  }
  f.box(0, (h + top) / 2, 0, w, h - top, 0.2, wall)
  f.box(0, (top + sill) / 2, -0.024, w, top - sill, 0.04, '#abc9ce', 'glass')
  for (const side of sides)
    f.box((side * w) / 2, (top + sill) / 2, 0, 0.083, top - sill, 0.14, sash)
  if (door) {
    for (const u of [-0.99, -0.04, 0.04, 0.99]) f.box(u, 1.23, 0, 0.068, 2.46, 0.12, sash)
    for (const y of [0.12, 1.03, 2.45, 3.065])
      f.box(0, y, 0, w, y === 0.12 ? 0.24 : 0.076, 0.12, sash)
    for (const a of sides) {
      f.box(a * 0.52, 1.04, 0.115, 0.87, 0.062, 0.094, '#cbaf7a', 'metal')
      // Circular automatic-door decals visible above the paired push bars.
      f.drum(a * 0.42, 1.661, 0.006, 0.202, 0.008, 0.202, '#e2bb3b', 'matte', 0, pi / 2)
      f.box(a * 0.42, 1.661, 0.014, 0.174, 0.039, 0.009, '#363439')
      f.box(a * 0.42, 1.411, 0.006, 0.276, 0.081, 0.009, '#e8e2d2')
    }
    f.box(0, 2.84, 0.083, 0.59, 0.246, 0.072, '#214130')
    sign(f, 'EXIT', 0, 2.84, 0.123, 0.58, 0.22, '#266442')
    return
  }
  for (let i = 1; i < columns; i++)
    f.box((i / columns - 0.5) * w, (top + sill) / 2, 0, 0.036, top - sill, 0.082, sash)
  for (let i = 1; i <= 3; i++) f.box(0, sill + ((top - sill) * i) / 3, 0, w, 0.038, 0.085, sash)
  f.box(0, top - 0.05, 0.097, w + 0.04, 0.088, 0.083, '#dad6c8')
  // Partially lowered roller shades, as seen above the oak desks.
  const drop = 0.16 + Math.abs(Math.sin(z * 2.4 + s)) * 0.48
  f.box(0, top - drop / 2, 0.12, w - 0.035, drop, 0.015, '#e5dfc9')
  f.box(0, top - drop, 0.12, w - 0.035, 0.023, 0.039, '#a0a293', 'metal')
}

function sideWall(frame, side, end, h) {
  const { box, level } = frame
  function wallRun(from, to) {
    if (to <= from) return
    box(7.48 * side, h / 2, (from + to) / 2, 0.2, h, to - from, wall)
    box(7.38 * side, 0.065, (from + to) / 2, 0.055, 0.13, to - from, '#645346')
  }
  let cursor = -21
  for (const pane of libraryWindows(level, side)) {
    const { z, width } = pane
    if (z > 4.1 && (level !== 2 || (side === 1 && z >= 15))) continue
    const half = width / 2
    wallRun(cursor, z - half)
    glazing(frame, side, pane, h)
    cursor = z + half
  }
  wallRun(cursor, end)
}

function studyDoor(frame, x, z, yaw, label) {
  const f = frame.at(x, z, yaw)
  f.box(0, 1.1, 0, 1.074, 2.2, 0.093, '#604b3b')
  f.box(0, 1.07, 0.052, 0.988, 2.12, 0.046, oak, 'wood')
  f.box(-0.27, 1.51, 0.093, 0.22, 0.79, 0.025, '#343d3e')
  f.box(0.315, 0.97, 0.117, 0.18, 0.047, 0.058, '#d5bd86', 'metal')
  frame.sign(f, label, 0, 2.42, 0.068, 1.09, 0.209)
}

// West doors are at the outer ends of the pair, east doors face one
// another across the central partition. Keep the marked openings clear.
function groupStudy(frame, s, h) {
  const { box, at, solid, sign } = frame
  const x = s * 5.84
  for (const z of [4.63, 9.78, 14.93]) {
    box(x, h / 2, z, 3.22, h, 0.147, '#5b5b44')
    solid(x, z, 3.22, 0.147, false)
    for (const a of sides) box(x, 0.074, z + a * 0.079, 3.2, 0.148, 0.03, '#756358')
  }
  for (const [z, direction, number] of s === 1
    ? [
        [9, -1, 231],
        [10.56, 1, 229],
      ]
    : [
        [5.41, 1, 218],
        [14.15, -1, 220],
      ]) {
    const mid = z + direction * 2.479
    const door = at(s * 4.24, z, (-s * pi) / 2)
    solid(s * 4.24, mid, 0.161, 3.709, false)
    box(s * 4.24, h / 2, mid, 0.161, h, 3.709, wall)
    box(s * 4.24, (h + 2.26) / 2, z, 0.154, h - 2.26, 1.32, wall)
    for (const a of sides) door.box(a * 0.636, 1.147, 0, 0.081, 2.297, 0.211, oak, 'wood')
    door.box(0, 2.272, 0, 1.351, 0.09, 0.215, oak, 'wood')
    sign(door, 'Group ' + number, 0, 2.529, 0.112, 0.91, 0.204)
    box(4.132 * s, 0.071, mid, 0.052, 0.142, 3.664, '#756358')
    box(x, 3.303, z + direction * 1.64, 0.49, 0.06, 2.641, '#fff8e4', 'light')
    // A dark end wall carries the display. Leave the window wall clear.
    display(at(x, z + direction * 4.179, direction < 0 ? 0 : pi), 1.397, 1.49)
    board(at(s * 4.328, mid, (s * pi) / 2), 1.8)
    const outlets = at(x, z + direction * 4.287, direction < 0 ? 0 : pi)
    for (const dx of [-0.622, 0.215, 0.48])
      outlets.box(dx, 0.852, 0, 0.147, 0.097, 0.034, '#eee5cf')
  }
  if (s === 1) {
    box(5.651, h / 2, 18.027, 3.658, h, 6.083, wall)
    solid(5.651, 18.027, 3.658, 6.083, false)
    studyDoor(frame, 3.78, 15.812, -pi / 2, 'Staff')
  }
}

// The first-floor stair has a wall rail and a trailing plant on a low
// wooden divider. Keep the whole assembly behind the transfer landing.
function stairReturn({ box, drum, oval }) {
  const rail = '#312e2b'
  box(-2.095, 1.85, 6.2, 0.044, 0.044, 3.3, rail, 'metal', 0, -Math.atan2(0.17, 0.288))
  box(-2.095, 1.011, 4.657, 0.044, 0.044, 0.257, rail, 'metal')
  for (const z of [4.59, 5.98, 7.39]) {
    const y = 1.011 + Math.max(0, z - 4.78) * (0.17 / 0.288)
    box(-2.149, y - 0.022, z, 0.141, 0.036, 0.046, rail, 'metal')
  }
  box(0.645, 0.57, 4.91, 1.27, 1.14, 0.46, oak, 'wood')
  box(0.645, 1.171, 4.91, 1.313, 0.062, 0.492, '#d59a62', 'wood')
  for (const s of sides) {
    box(2.29 * s, 0.073, 4.49, 0.214, 0.146, 0.032, oak, 'wood')
    box(2.39 * s, 0.073, 5.38, 0.024, 0.146, 1.812, oak, 'wood')
  }
  // A small trailing plant cascades over the stair divider. Keep the
  // silhouette fine and uneven rather than scaling up a lobby planter.
  drum(0.242, 1.412, 4.85, 0.263, 0.42, 0.263, '#90293d')
  drum(0.242, 1.613, 4.85, 0.287, 0.046, 0.287, '#7d2334')
  const runs = [8, 15, 9, 5, 13, 10]
  for (const [strand, length] of runs.entries()) {
    const side = (strand - 2.5) * 0.066
    const x = 0.242 + 1.26 * side,
      z = 4.58 - 0.009 * strand
    let u = 0.242 + side * 0.46,
      v = 1.61,
      t = 4.85
    let index = 0
    function trailing(a, b, c, count) {
      const dx = a - u,
        dy = b - v,
        dz = c - t
      const h = Math.hypot(dx, dy, dz)
      box(
        (a + u) / 2,
        (b + v) / 2,
        (c + t) / 2,
        0.009,
        h + 0.004,
        0.009,
        '#56502d',
        'matte',
        Math.atan2(dx, dz),
        Math.acos(dy / h),
      )
      for (let i = 1; i <= count; i++, index++) {
        const f = i / count
        const yaw = index * 2.66 + strand
        const pitch = 1.16 + 0.33 * Math.cos(yaw + strand)
        const reach = 0.044 * Math.sin(pitch)
        const tone = ['#495325', '#753542', '#576630', '#3d4628', '#723039', '#838944'][
          (strand + index) % 6
        ]
        // Place the petiole just inside the leaf, on the local long axis.
        oval(
          u + f * dx - reach * Math.sin(yaw),
          v + f * dy - 0.044 * Math.cos(pitch),
          t + f * dz - reach * Math.cos(yaw),
          0.072,
          0.126,
          0.021,
          tone,
          'matte',
          yaw,
          pitch,
        )
      }
      u = a
      v = b
      t = c
    }
    trailing(x, 1.78, 4.717, 2)
    trailing(x, 1.66, z, 2)
    trailing(x + 0.06 * Math.sin(strand * 2.4), 1.66 - 0.061 * length, z, length)
  }
}

function centralStair(frame, h) {
  const { level, box, at, solid, sign } = frame
  // Stair and lift share one central core. Floor transitions start on the
  // landing, without routing the walker into an unmodeled flight.
  solid(0, 9.02, 4.7, 9.02, false)
  for (const s of sides) box(s * 2.29, h / 2, 9, 0.18, h, 9, wall)
  box(0, h / 2, 11.02, 4.54, h, 4.99, wall)
  box(0, h / 2, 8.49, 4.5, h, 0.21, '#f2eddf', level === 3 ? 'light' : 'matte')
  const front = at(0, 4.53, pi)
  const top = level === 3 ? 2.87 : level === 0 ? 2.8 : 2.96
  box(0, (h + top) / 2, 4.6, 4.5, h - top, 0.22, wall)
  box(0, top - 0.05, 4.58, 4.44, 0.084, 0.23, '#c0aa8c')
  if (level !== 3) sign(front, 'Stairs', 0, top + 0.165, 0.072, 0.74, 0.191)
  if (level === 3) {
    // The pale stair landing breaks the dark carpet at the opening.
    box(0, -0.026, 6.268, 4.4, 0.063, 4.36, '#d7c6a8')
    box(0, 0.013, 4.056, 4.4, 0.027, 0.051, '#afa28c', 'metal')
    // Cabinet and short return of the white stair in the library reverse view.
    front.box(-0.14, 0.237, -1.02, 1.86, 0.47, 0.48, oak, 'wood')
    front.box(-0.14, 0.51, -1.02, 1.91, 0.07, 0.53, '#dda76f', 'wood')
    front.box(-0.14, 0.897, -1.22, 1.86, 0.839, 0.12, '#ba7b48', 'wood')
    front.box(-0.14, 1.311, -1.14, 1.96, 0.055, 0.34, '#d7a06f', 'wood')
    for (const x of [-0.91, 0.63]) {
      front.box(x, 0.658, -1.02, 0.32, 1.31, 0.539, oak, 'wood')
      front.box(x, 0.946, -0.739, 0.095, 0.062, 0.147, '#504637', 'metal')
    }
    front.cone(0.665, 1.53, -1.15, 0.254, 0.397, 0.254, '#90293d', 'matte', 0, pi)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      front.oval(
        0.665 + 0.099 * Math.cos(a),
        1.765,
        -1.15 + 0.099 * Math.sin(a),
        0.066,
        0.222,
        0.034,
        i % 2 ? '#597935' : '#385b29',
        'matte',
        -a,
        0,
        -0.83,
      )
      front.oval(
        0.58 - 0.346 * Math.sin(i * 0.163),
        1.816 - i * 0.079,
        -1.14 + 0.456 * Math.min(1, i / 5),
        0.085,
        0.121,
        0.037,
        '#68843b',
        'matte',
        a,
        0,
        -0.45,
      )
    }
    for (const x of [-1.12, 1.12])
      front.drum(x, 2.817, -0.145, 0.146, 0.117, 0.146, '#fff3c9', 'light')
  }
  for (let i = 0; i < 10; i++) {
    const y = 0.17 * (i + 1)
    const x = level === 3 ? -1.46 : -1.02
    const z = 4.93 + i * 0.288
    const width = level === 3 ? 1.3 : 1.91
    box(x, y / 2, z, width, y, 0.298, level === 1 ? '#cbbda3' : '#e9dfcc')
    if (level === 1) {
      box(x, y + 0.002, z - 0.1, width, 0.006, 0.046, '#3b3732')
      box(-2.085, (y + 0.112) / 2, z, 0.23, y + 0.112, 0.288, '#b7a990')
    } else box(x, y, z - 0.135, width, 0.024, 0.036, trim)
  }
  if (level === 1) stairReturn(at(0, 0))
  for (const x of [-2.04, level === 3 ? -0.8 : 0]) {
    if (level === 1 && x < 0) continue
    for (let i = 0; i <= 8; i += 4)
      box(x, 0.55 + (i + 1) * 0.17, 4.88 + i * 0.288, 0.032, 1.02, 0.032, sash)
    box(x, 1.893, 6.1, 0.064, 0.07, 3.27, oak, 'wood', 0, -Math.atan2(0.17, 0.288))
  }
  box(0, 3.04, 5.72, 3.81, 0.065, 1.58, '#fffbe6', 'light')
  const lift = at(-2.415, 11.22, -pi / 2)
  lift.box(0, 1.18, 0, 1.76, 2.36, 0.12, sash)
  for (const s of sides) lift.box(s * 0.398, 1.117, 0.068, 0.78, 2.23, 0.065, '#acaea7', 'metal')
  lift.box(1.068, 1.06, 0.047, 0.176, 0.4, 0.093, sash)
  for (const y of [0.99, 1.14]) lift.box(1.068, y, 0.104, 0.066, 0.066, 0.013, '#ffecbf', 'light')
  sign(lift, 'Elevator', 0, 2.55, 0.072, 1.05, 0.21)
  sign(lift, String(level), 0, 2.32, 0.072, 0.29, 0.13)
}

export function envelope(frame) {
  const { level, at, box, solid, sign } = frame
  const end = level === 1 ? 14.96 : 21,
    h = level === 3 ? 6.1 : level === 0 ? 3.09 : 3.34
  if (level === 0) lowerEnvelope(frame, h)
  else for (const s of sides) sideWall(frame, s, end, h)
  for (const z of [-21, end]) box(0, h / 2, z, 15, h, 0.22, wall)
  box(0, h + 0.08, (end - 21) / 2, 15, 0.16, end + 21, wall)
  // Restrooms and north stair, with a lounge at the northwest corner.
  box(1.84, h / 2, -19.46, 11.12, h, 3.18, wall)
  solid(1.84, -19.46, 11.12, 3.18, false)
  box(6.57, h / 2, -16.88, 1.65, h, 2.02, wall)
  solid(6.57, -16.88, 1.65, 2.02, false)
  studyDoor(frame, 6.46, -15.824, 0, 'North stair')
  for (const s of sides) studyDoor(frame, s * 1.33, -17.825, 0, 'Restroom')
  const north = at(2.91, -17.81)
  north.box(0, 0.51, 0, 1.02, 1.02, 0.44, '#858b88', 'metal')
  north.box(0, 1.099, 0.06, 0.94, 0.214, 0.28, '#bfc1bb', 'metal')
  sign(north, 'Water', 0, 1.54, 0.072, 0.59, 0.157)
  solid(2.91, -17.74, 1, 0.4)
  centralStair(frame, h)
  if (level === 0) {
    lowerAisles(frame, h)
    return frame.panes
  }
  for (const s of sides) {
    const width = level === 2 ? 3.15 : 3.61
    const x = (7.48 - width / 2) * s
    if (level === 2) {
      groupStudy(frame, s, h)
    } else {
      box(x, h / 2, 9.79, width, h, 10.29, wall)
      solid(x, 9.79, width, 10.29, false)
    }
    if (level !== 2 && (s === 1 || level === 3)) {
      for (let i = 0; i < 2; i++)
        studyDoor(
          frame,
          (7.44 - width) * s,
          6.24 + 4.66 * i,
          (-s * pi) / 2,
          level === 3 ? 'Staff' : 'DocuServe',
        )
    }
    box(3.115 * s, 2.79, 4.54, 1.42, 0.57, 0.213, wall)
    const portal = at(3.115 * s, 4.525, pi)
    if (level === 3) {
      portal.box(-s * 0.124, 2.393, -0.13, 0.501, 0.23, 0.094, '#eef1d5')
      sign(portal, 'EXIT', -s * 0.124, 2.393, -0.076, 0.469, 0.217, '#365f48')
    } else
      sign(
        portal,
        s === 1 ? (level === 2 ? 'Study' : 'Staff') : 'Elevator',
        0,
        2.74,
        0.119,
        0.92,
        0.194,
      )
    box(3.13 * s, 2.97, 9.89, 1.59, 0.12, 10.37, wall)
    for (const z of [6.15, 9.45, 12.68]) {
      box(3.13 * s, 2.891, z, 0.38, 0.062, 0.66, '#fff3d5', 'light')
    }
  }
  return frame.panes
}
