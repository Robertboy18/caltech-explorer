import { planPoint } from './fairchildPlan'
import { readingChair, taskChair } from './fairchildFittings'

const pi = Math.PI,
  sides = [-1, 1]
const wall = '#dedbd5',
  steel = '#333539',
  walnut = '#875336'
const ceiling = 2.884,
  divider = -1.732
const entrances = [
  [-2.634, 'Group 326'],
  [3.112, 'Media 328'],
]

function portal(frame, x, label) {
  const { at, sign } = frame
  const f = at(x, 14.988, pi)
  f.box(0, 2.677, 0, 1.35, 0.833, 0.173, wall)
  for (const s of sides) f.box(s * 0.651, 1.162, 0, 0.086, 2.324, 0.206, walnut, 'wood')
  f.box(0, 2.268, 0, 1.36, 0.087, 0.208, walnut, 'wood')
  sign(f, label, 0, 2.558, 0.097, 1.14, 0.218)
}

function enclosure(frame) {
  const { box, solid } = frame
  box(0, ceiling + 0.08, 17.969, 15, 0.16, 6.04, wall)
  box(0, ceiling + 0.08, 14.261, 7.73, 0.16, 1.483, wall)
  box(0, ceiling - 0.024, 14.167, 1.321, 0.053, 0.373, '#fff8dd', 'light')
  for (const [x, label] of entrances) portal(frame, x, label)
  for (const [a, b] of [
    [-7.48, -3.285],
    [-1.983, 2.461],
    [3.763, 7.48],
  ]) {
    const x = (a + b) * 0.5,
      w = b - a
    box(x, ceiling / 2, 14.988, w, ceiling, 0.145, wall)
    solid(x, 14.988, w, 0.145, false)
    box(x, 0.064, 15.065, w, 0.128, 0.031, steel)
  }
  box(divider, ceiling / 2, 17.989, 0.152, ceiling, 5.979, wall)
  solid(divider, 17.989, 0.152, 5.979, false)
  for (let i = -11; i <= 11; i++)
    box(i * 0.62, ceiling - 0.007, 17.973, 0.012, 0.025, 6.07, '#acaaa6')
  for (let i = 0; i < 6; i++)
    box(0, ceiling - 0.006, 14.96 + 1.204 * i, 14.94, 0.025, 0.012, '#acaaa6')
  for (const x of [-5.89, -3.41, -0.31, 2.17, 4.65, 6.51])
    for (const z of [15.563, 17.97, 20.374]) {
      box(x, ceiling - 0.027, z, 0.601, 0.038, 1.185, '#8f928e')
      box(x, ceiling - 0.048, z, 0.524, 0.019, 1.104, '#fffcee', 'light')
    }
}

export function board(f, width) {
  f.box(0, 1.381, 0.014, width, 1.544, 0.079, '#b5b4ae', 'metal')
  f.box(0, 1.381, 0.059, width - 0.04, 1.504, 0.034, '#f9f8f4')
  f.box(0, 0.653, 0.099, width - 0.045, 0.039, 0.127, '#b0afb0', 'metal')
  for (let i = 0; i < 3; i++)
    f.box(
      width / 2 - 0.31 - 0.33 * i,
      0.684,
      0.124,
      0.216,
      0.023,
      0.026,
      ['#273649', '#953a32', '#407067'][i],
    )
}

// The library lists mobile whiteboards on 1 and 3. Their positions change.
export function mobileBoard(f) {
  board(f, 1.551)
  f.solid(0, 0, 1.717, 0.598, false)
  f.box(0, 0.393, 0, 1.625, 0.038, 0.043, steel)
  for (const s of sides) {
    const x = s * 0.805
    f.box(x, 1.084, 0, 0.052, 1.967, 0.061, steel)
    f.box(x, 0.124, 0, 0.064, 0.054, 0.588, steel)
    for (const a of sides)
      f.drum(x, 0.053, 0.232 * a, 0.103, 0.041, 0.103, steel, 'matte', 0, 0, pi / 2)
  }
}

export function display(f, width = 1.42, y = 1.53) {
  const height = (width * 9) / 16
  f.box(0, y, 0, width + 0.074, height + 0.074, 0.082, '#1e1e23')
  f.box(0, y, 0.041, width, height, 0.022, '#23272e', 'metal')
  f.box(0, y - height / 2 - 0.024, 0.052, 0.166, 0.022, 0.012, '#625e5a')
  f.box(0, y - height / 2 - 0.023, 0.059, 0.026, 0.009, 0.007, '#d6874f', 'light')
}

function row(k, frame, x, z, w, seats, tables, media) {
  const { box, solid } = frame
  const span = w / tables
  solid(x, z, w, 0.569)
  for (let i = 0; i < tables; i++) {
    const mid = x - w / 2 + span * (i + 0.5)
    box(mid, 0.722, z, span - 0.009, 0.045, 0.568, steel)
    box(
      mid,
      0.753,
      z,
      span - 0.039,
      0.027,
      0.549,
      media ? '#ecebe3' : '#ad734e',
      media ? 'matte' : 'wood',
    )
    for (const s of sides) {
      const u = mid + s * (span / 2 - 0.124)
      box(u, 0.371, z, 0.059, 0.691, 0.078, steel, 'metal')
      box(u, 0.046, z, 0.073, 0.062, 0.574, steel)
    }
  }
  for (let i = 0; i < seats; i++) {
    const u = x + w * ((i + 0.5) / seats - 0.5)
    const [a, b] = planPoint(3, u, z - 0.615)
    if (media) taskChair(k, a, b, pi, '#862438')
    else readingChair(k, a, b, pi)
  }
}

// The third-floor diagram shows table rows. The study guide specifies
// 20 seats and a 90-inch display in 328. Distribute them either side
// of the aisle, leaving room to enter and use every chair.
export function seminarRooms(k, frame) {
  enclosure(frame)
  for (let i = 0; i < 3; i++) {
    const z = 16.543 + i * 1.764
    row(k, frame, -5.175, z, 3.893, 3, 3, false)
    if (i === 2) row(k, frame, 3.095, z, 7.477, 8, 5, true)
    else {
      row(k, frame, 0.825, z, 2.912, 3, 2, true)
      row(k, frame, 5.357, z, 2.91, 3, 2, true)
    }
  }
  board(frame.at(-4.663, 20.866, pi), 4.074)
  board(frame.at(2.969, 20.866, pi), 8.779)
  const screen = frame.at(divider + 0.183, 18.241, pi / 2)
  display(screen, 1.993, 1.506)
  screen.box(0, 2.147, 0.013, 0.193, 0.074, 0.096, '#252624')
  const projector = frame.at(2.392, 20.331, pi)
  projector.box(0, 2.761, 0, 0.062, 0.25, 0.082, steel)
  projector.box(0, 2.634, 0, 0.417, 0.124, 0.358, '#d5d4ce')
  projector.box(0.092, 2.619, -0.181, 0.13, 0.075, 0.013, '#283236')
}
