import { painted } from './roomKit'

const white = '#e8e6e0',
  nickel = '#aaa9a6',
  ink = '#262932',
  slate = '#232732',
  blue = '#182d60'
const pi = Math.PI

// Chairs face along -z at zero yaw. Attach the sitting position to the same
// transform used by the seat frame, even for a chair pushed back at an angle.
function chair(kit, x, z, yaw, swivel = false, seats) {
  const { box, drum, contact } = kit
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const part = (u, h, v, w, t, d, color = ink, pitch = 0) =>
    box(x + u * c - v * s, h, z + u * s + v * c, w, t, d, color, 'matte', -yaw, pitch)
  const dark = swivel ? '#242428' : '#24323b'
  part(0, 0.466, 0, 0.442, 0.063, 0.42, swivel ? '#373638' : '#27303b')
  part(0, 0.426, 0, 0.379, 0.031, 0.368, ink)
  part(0, 0.669, 0.209, 0.401, 0.262, 0.038, dark, 0.101)
  part(0, 0.811, 0.232, 0.428, swivel ? 0.161 : 0.057, 0.043, dark, 0.146)
  if (swivel) {
    drum(x, 0.275, z, 0.065, 0.302, 0.065, nickel, 'metal')
    drum(x, 0.204, z, 0.086, 0.164, 0.086, ink)
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * pi) / 5,
        dx = Math.sin(a),
        dz = Math.cos(a)
      box(x + dx * 0.131, 0.096, z + dz * 0.131, 0.038, 0.038, 0.28, ink, 'matte', a, 0.143)
      drum(x + dx * 0.249, 0.036, z + dz * 0.249, 0.071, 0.041, 0.071, ink, 'matte', a, pi / 2)
    }
    for (const side of [-1, 1]) {
      part(0.207 * side, 0.565, 0, 0.023, 0.244, 0.038)
      part(0.213 * side, 0.682, -0.031, 0.045, 0.034, 0.226)
    }
    part(0, 0.726, 0.236, 0.053, 0.471, 0.031, ink, 0.117)
  } else {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1])
        part(0.172 * side, 0.221, 0.164 * end, 0.02, 0.462, 0.02, '#464746', -0.126 * end)
      part(0.185 * side, 0.506, 0.187, 0.019, 0.183, 0.025, ink, 0.08)
    }
  }
  contact(x, z, 0.5, 0.47, 0.32)
  seats?.push({ x, z, y: 1.228, yaw, pitch: -0.04 })
}

function carrels(kit) {
  const { box, solid, drum } = kit
  // Library study photo. Navy laminate, translucent screens, birch edging
  // and task chairs. A row of bays looking north, with a break at the pier.
  for (let j = 0; j < 9; j++) {
    const x = (j < 5 ? -9.98 : -2.74) + (j % 5) * 1.37
    box(x, 0.755, -6.817, 1.25, 0.042, 0.698, '#f4d6b2', 'wood')
    box(x, 0.406, -7.123, 1.246, 0.58, 0.054, blue)
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.605
      box(a, 0.473, -6.411, 0.059, 0.551, 1.47, '#143373')
      box(a, 0.755, -6.411, 0.064, 0.03, 1.477, '#f9e7cd')
      box(a, 0.988, -6.411, 0.033, 0.451, 1.469, '#d7dbdd')
      box(a, 1.213, -6.411, 0.032, 0.013, 1.437, white)
      for (const z of [-7.07, -5.77]) {
        box(a, 0.132, z, 0.069, 0.251, 0.069, white)
        drum(a, 0.016, z, 0.056, 0.031, 0.056, ink)
      }
      box(a, 0.556, -5.683, 0.07, 1.075, 0.064, white)
    }
    box(x, 0.975, -7.139, 1.204, 0.427, 0.032, '#dfe2e0')
    box(x, 0.783, -7.021, 0.234, 0.022, 0.075, '#777775', 'metal')
    for (const a of [-0.054, 0.054]) drum(x + a, 0.797, -7.021, 0.031, 0.009, 0.031, ink)
    const offset = j === 2 ? 0 : 0.091 * Math.sin(2.19 * j)
    chair(kit, x + offset, -6.01 + offset, -offset * 1.42, true, kit.seats)
    solid(x, -6.404, 1.265, 1.489)
  }
}

function studyPod(kit, x, z) {
  const { box, drum, solid, panel } = kit
  // The photo shows a tall mobile booth with a gable and a suspended task
  // light. The library places two on the north side. Bay positions vary.
  const half = 1.011,
    depth = 1.395
  const felt = '#3c3736'
  for (const side of [-1, 1]) {
    const a = x + side * half
    box(a, 0.918, z, 0.048, 1.615, depth, white)
    box(a - side * 0.043, 1.074, z, 0.049, 1.264, depth - 0.014, felt)
    box(a - side * 0.234, 0.289, z, 0.434, 0.362, depth - 0.021, white)
    box(a - side * 0.234, 0.508, z, 0.437, 0.09, depth - 0.03, '#433d3a')
    box(a - side * 0.454, 0.482, z, 0.019, 0.033, depth - 0.035, '#e1ddd5')
    box(x + side * 0.501, 1.857, z, 1.078, 0.046, depth, white, 'matte', 0, 0, side * -0.31)
    box(x + side * 0.501, 1.818, z, 1.03, 0.04, depth - 0.005, felt, 'matte', 0, 0, side * -0.31)
    for (const end of [-1, 1])
      drum(
        a - side * 0.156,
        0.064,
        z + end * 0.549,
        0.122,
        0.057,
        0.122,
        '#41444a',
        'metal',
        0,
        pi / 2,
      )
  }
  box(x, 0.129, z, 2.053, 0.069, depth, white)
  box(x, 0.937, z + depth / 2 - 0.02, 1.952, 1.511, 0.034, '#ebebe6')
  for (let j = 0; j < 12; j++)
    box(x, 1.702 + j * 0.023, z + depth / 2 - 0.02, 1.951 - j * 0.155, 0.024, 0.033, white)
  box(x, 0.47, z, 0.077, 0.641, 0.211, ink, 'metal')
  box(x, 0.828, z, 0.924, 0.043, 1.029, '#f7f2e7')
  box(x, 0.864, z + 0.462, 0.25, 0.056, 0.047, nickel)
  for (let j = -1; j <= 1; j++) box(x + j * 0.076, 0.867, z - 0.401, 0.037, 0.029, 0.006, '#635d5b')
  drum(x, 1.843, z, 0.011, 0.293, 0.011, ink)
  kit.cone(x, 1.655, z, 0.201, 0.151, 0.201, '#ffe9b6', 'light')
  // Continuous dry-erase back, tray and erasable geometry sketches.
  panel(
    x,
    1.239,
    z + 0.654,
    1.921,
    0.931,
    painted(768, 372, (c) => {
      c.fillStyle = '#e1e1df'
      c.fillRect(0, 0, 768, 372)
      c.fillStyle = '#737d85'
      c.font = 'italic 19px Georgia'
      c.fillText('ω = 2π / T', 58, 74)
      c.fillText('r = a (1 − cos θ)', 391, 103)
      c.fillStyle = '#536c8677'
      for (let i = 0; i < 330; i++)
        c.fillRect(57 + i * 0.76, 143 - 37 * Math.sin(i * 0.036), 1.6, 1.7)
      c.fillRect(50, 143, 275, 1)
      c.fillRect(57, 98, 1, 112)
      for (let i = 0; i < 610; i++) {
        const a = (i * pi) / 305,
          r = 43 * (1 - Math.cos(a))
        c.fillRect(504 + r * Math.cos(a), 181 + r * Math.sin(a), 1.4, 1.4)
      }
      c.fillStyle = '#a9807c7d'
      for (let j = 0; j < 7; j++) {
        const x = 212 + j * 14
        c.fillRect(x, 245, 1, 14)
        c.fillRect(x, 245, 11, 1)
        c.fillRect(x + 11, 245, 1, 14)
      }
    }),
    pi,
  )
  box(x, 1.028, z + 0.579, 0.738, 0.028, 0.096, '#c9c4bf', 'metal')
  box(x + 0.146, 1.051, z + 0.564, 0.128, 0.023, 0.02, '#43515f')
  solid(x, z, 2.066, depth)
}

// aisleSide picks the chair, if any, that opens directly onto the walkway.
function foldingTable(kit, x, z, w = 1.397, aisleSide, seats) {
  const { box, solid, drum } = kit
  const d = 0.511
  box(x, 0.765, z, d, 0.04, w, '#e7e5df')
  box(x, 0.735, z, d - 0.009, 0.028, w - 0.004, '#969591')
  box(x - 0.12, 0.608, z, 0.023, 0.204, w - 0.161, '#c7c6c4')
  for (const s of [-1, 1]) {
    const v = z + s * (w / 2 - 0.084)
    box(x, 0.407, v, 0.065, 0.653, 0.053, nickel, 'metal')
    box(x, 0.107, v, 0.498, 0.049, 0.052, nickel, 'metal')
    for (const side of [-1, 1])
      drum(x + side * 0.199, 0.04, v, 0.077, 0.041, 0.077, ink, 'matte', 0, pi / 2)
    chair(kit, x + 0.51, z + w * 0.242 * s, -pi / 2, false, s === aisleSide ? seats : undefined)
  }
  solid(x + 0.219, z, 1.017, w, true, 0, 1.08)
}

function classroom(kit) {
  const { box, panel } = kit
  // 20 mobile tables for 40 people. Keep a through aisle between the two
  // banks. The plan and photos show different movable configurations.
  const aisleSeats = []
  for (let i = 0; i < 6; i++) {
    const x = -3.818 + 1.418 * i
    foldingTable(kit, x, 5.395, 1.26, -1, aisleSeats)
    foldingTable(kit, x, 6.671, 1.26)
  }
  for (let i = 0; i < 5; i++)
    foldingTable(kit, -3.184 + 1.395 * i, 3.329, 1.134, 1, aisleSeats)
  for (let i = 0; i < 3; i++) foldingTable(kit, 5.92 + 1.397 * i, 6.376)
  // Pin boards along the core. The prints are abstracted notices.
  const colors = ['#485a9b', '#258391', '#ac555e', '#95873a', '#72935f']
  for (let i = 0; i < 5; i++) {
    const x = -2.44 + 1.145 * i
    box(x, 1.528, 2.727, 1.13, 1.065, 0.036, colors[i])
    for (let j = 0; j < 9; j++) {
      const a = x + ((j % 3) - 1) * 0.308 + kit.random() * 0.076 - 0.05,
        b = 1.508 + (Math.floor(j / 3) - 1) * 0.296 + kit.random() * 0.056
      const roll = (kit.random() - 0.5) * 0.27
      box(a, b, 2.759, 0.209, 0.249, 0.007, j % 4 ? white : '#f6e7b9', 'matte', 0, 0, roll)
      for (let k = -2; k < 3; k++)
        box(a, b + 0.028 * k, 2.764, 0.13, 0.008, 0.004, k === 2 ? colors[(j + 1) % 5] : nickel)
      box(a, b + 0.097, 2.767, 0.014, 0.014, 0.007, blue)
    }
  }
  // East face of the southwest resource room.
  box(-6.709, 1.565, 5.788, 0.132, 3.13, 3.205, '#cd6d40')
  box(-6.619, 1.472, 6.31, 0.082, 0.665, 1.152, '#242527')
  box(-6.571, 1.471, 6.31, 0.021, 0.602, 1.092, '#323439', 'metal')
  box(-6.583, 1.076, 4.9, 0.074, 2.152, 0.981, '#42454a')
  box(-6.545, 1.047, 4.9, 0.027, 2.087, 0.887, '#918e85')
  box(-6.521, 1.553, 4.9, 0.025, 0.657, 0.659, '#524f46')
  box(-6.5, 1.556, 4.9, 0.024, 0.58, 0.563, '#adb4b0')
  box(-6.508, 0.948, 5.25, 0.066, 0.086, 0.154, nickel, 'metal')
  panel(
    -6.464,
    1.531,
    4.712,
    0.142,
    0.173,
    painted(96, 117, (c) => {
      c.fillStyle = white
      c.fillRect(0, 0, 96, 117)
      c.fillStyle = ink
      for (let i = 0; i < 6; i++) c.fillRect(12, 23 + 10 * i, 56, 3)
    }),
    pi / 2,
  )
  return aisleSeats
}

function mobileBoard({ box, drum, solid }, x, z) {
  box(x, 1.231, z, 1.623, 1.146, 0.049, '#a5a6a2', 'metal')
  box(x, 1.235, z, 1.571, 1.084, 0.055, '#f8f9f7')
  for (const sign of [-1, 1]) {
    const a = x + 0.814 * sign
    box(a, 0.989, z, 0.034, 1.739, 0.055, nickel, 'metal')
    box(a, 0.115, z, 0.067, 0.044, 0.607, nickel, 'metal')
    for (const s of [-1, 1])
      drum(a, 0.054, z + s * 0.262, 0.098, 0.038, 0.098, ink, 'matte', pi / 2, pi / 2)
  }
  box(x, 0.674, z - 0.06, 1.332, 0.024, 0.082, nickel)
  for (let j = 0; j < 3; j++)
    box(
      x - 0.23 + j * 0.153,
      0.698,
      z - 0.066,
      0.132,
      0.018,
      0.031,
      ['#343333', blue, '#ba393c'][j],
    )
  solid(x, z, 1.666, 0.563)
}

function east(kit) {
  const { box, solid, drum } = kit
  for (const [i, [x, z]] of [
    [7.3, -3.151],
    [8.47, 1.832],
    [7.519, 4.387],
  ].entries()) {
    drum(x, 0.742, z, 1.045, 0.038, 1.045, i === 0 ? '#d2a179' : '#e7e4db', 'wood')
    drum(x, 0.392, z, 0.068, 0.715, 0.068, nickel, 'metal')
    drum(x, 0.049, z, 0.55, 0.062, 0.55, nickel, 'metal')
    for (const sign of [-1, 1]) {
      chair(kit, x - 0.014, z + sign * 0.763, sign === 1 ? 0 : pi, true, kit.seats)
      solid(x, z + sign * 0.763, 0.55, 0.55)
    }
    solid(x, z, 1.06, 1.06)
  }
  mobileBoard(kit, 8.574, -5.402)
  mobileBoard(kit, 7.296, -0.78)
  // Vending is shown in a small alcove on the east wall.
  for (let j = 0; j < 2; j++) {
    const z = 0.482 + j * 0.973
    box(10.674, 0.94, z, 0.552, 1.881, 0.958, '#34363b')
    box(10.364, 1.111, z - 0.03, 0.074, 1.31, 0.754, '#233242')
    for (let k = 0; k < 5; k++) {
      const y = 0.551 + 0.222 * k
      box(10.37, y, z - 0.038, 0.166, 0.025, 0.723, '#878993')
      for (let i = 0; i < 7; i++) {
        const v = z - 0.328 + i * 0.096
        const color = ['#cc5135', '#489f79', '#d99b48', '#7395bd', '#c59e58'][
          (i * 2 + k + 3 * j) % 5
        ]
        if (j) {
          drum(10.329, y + 0.092, v, 0.067, 0.162, 0.067, color)
          drum(10.329, y + 0.103, v, 0.069, 0.037, 0.069, white)
        } else box(10.334, y + 0.087, v, 0.047, 0.13, 0.076, color)
      }
    }
    box(10.27, 1.093, z - 0.031, 0.022, 1.24, 0.743, '#c6e7ff', 'glass')
    box(10.322, 0.91, z + 0.402, 0.12, 0.36, 0.095, '#252424')
    box(10.255, 1.029, z + 0.402, 0.017, 0.078, 0.085, '#84eac8', 'light')
    box(10.37, 0.269, z, 0.114, 0.213, 0.593, '#1d1d22')
    solid(10.646, z, 0.778, 0.961)
  }
}

function west({ box, solid, drum, random }) {
  // Copier, just to the right when exiting the elevators.
  box(-10.36, 0.535, -2.186, 0.686, 1.063, 0.747, '#d4d2cf')
  for (let i = 0; i < 3; i++) {
    box(-9.995, 0.19 + i * 0.18, -2.186, 0.06, 0.17, 0.693, '#eeefed')
    box(-9.962, 0.226 + i * 0.18, -2.186, 0.012, 0.041, 0.231, '#484849')
  }
  box(-10.176, 0.882, -2.186, 0.436, 0.338, 0.661, '#323337')
  box(-10.317, 1.081, -2.186, 0.767, 0.111, 0.75, '#f1f1f1')
  box(-10.287, 1.174, -2.182, 0.477, 0.091, 0.67, '#878583')
  box(-10.274, 1.235, -2.193, 0.358, 0.033, 0.521, '#fafafa')
  box(-9.873, 1.073, -1.83, 0.097, 0.194, 0.264, '#212326', 'matte', 0, 0, -0.457)
  box(-9.813, 1.099, -1.83, 0.014, 0.143, 0.223, '#a2d5db', 'light', 0, 0, -0.457)
  solid(-10.33, -2.186, 0.853, 0.756)
  // The shelves behind the open classroom are visible in the library photo.
  for (let j = 0; j < 3; j++) {
    const z = 1.841 + j * 1.058
    box(-10.51, 1.032, z, 0.18, 2.064, 1.052, '#54493d')
    for (const s of [-1, 1]) box(-10.41, 1.032, z + s * 0.506, 0.393, 2.061, 0.042, '#968167')
    for (let i = 0; i < 6; i++) {
      const y = 0.085 + i * 0.318
      box(-10.392, y, z, 0.409, 0.034, 1.017, '#b39c7b')
      for (let k = 0; k < 19; k++) {
        const h = 0.163 + 0.127 * random()
        box(
          -10.368,
          y + 0.018 + h / 2,
          z - 0.442 + 0.049 * k,
          0.204,
          h,
          0.044,
          ['#90352a', '#f1e4c5', '#312e2b', '#334955', '#476746', '#a6643e'][
            Math.floor(random() * 6)
          ],
        )
      }
    }
    solid(-10.456, z, 0.53, 1.063)
  }
}

export function furniture(kit) {
  carrels(kit)
  for (const x of [-1.419, 1.557]) studyPod(kit, x, -3.428)
  const aisleSeats = classroom(kit)
  west(kit)
  east(kit)
  // Appended last so that earlier seat indices stay stable.
  kit.seats.push(...aisleSeats)
}
