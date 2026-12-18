import * as T from 'three'
import { roomKit, painted, polishedFloor } from './roomKit'
import { figures } from './people'
import { cafe } from './cafe'
import { market } from './market'

// North doors in campus coordinates (130.2,25.55); local east glass at x=-3.3.
// See docs/realism.md for the matched views and the limits of this survey.
const dark = '#26252b',
  metal = '#9f9fa0',
  white = '#eeede8',
  red = '#e11323'
const oak = '#eab579',
  pi = Math.PI

function shell({ box, drum, solid, panel }) {
  const frame = '#29292a'
  box(4.2, 4.28, -8.2, 15.3, 0.21, 27.4, '#272629')
  // The lounge opens up to the south. A service wall separates the C-store.
  box(11.72, 2.12, 1.25, 0.2, 4.24, 8.5, white)
  box(8.8, 2.12, -2.79, 5.94, 4.24, 0.16, white)
  box(5.92, 2.12, -12.27, 0.2, 4.24, 19, white)
  box(5.79, 0.08, -12.26, 0.075, 0.16, 18.9, dark)
  box(1.28, 2.1, -21.98, 9.21, 4.2, 0.2, '#dad8d2')
  box(9.79, 2.12, 5.43, 4.1, 4.24, 0.17, white)
  box(4.76, 0.12, 5.32, 5.93, 0.24, 0.19, metal)
  box(-2.45, 0.12, 5.32, 1.71, 0.24, 0.19, metal)
  for (const x of [-3.31, -1.51, 1.51, 3.06, 4.61, 6.16, 7.71]) {
    box(x, 2.1, 5.38, 0.079, 4.2, 0.17, frame)
  }
  for (const y of [0.21, 3.19, 3.99]) box(2.2, y, 5.38, 11.06, 0.064, 0.165, frame)
  box(4.65, 1.75, 5.4, 6.14, 3.09, 0.018, '#b0dbdf', 'glass')
  box(-2.48, 1.75, 5.4, 1.69, 3.09, 0.018, '#b0dbdf', 'glass')
  for (let j = 0; j <= 19; j++) {
    const z = 5.38 - j * 1.437
    box(-3.295, 2.1, z, 0.181, 4.2, 0.058, frame)
    if (j % 5 === 4) {
      solid(-3.15, z, 0.36, 0.29)
      box(-3.15, 2.08, z, 0.36, 4.16, 0.29, '#393738')
    }
    if (j < 19) box(-3.3, 1.73, z - 0.718, 0.018, 3.03, 1.389, '#a6d0dc', 'glass')
  }
  for (const y of [0.16, 3.19, 3.99])
    box(-3.295, y, -8.265, 0.2, y < 1 ? 0.23 : 0.065, 27.32, frame)
  // Recessed doors, transom, jambs and push bars seen in the Pankow photos.
  for (const s of [-1, 1]) {
    box(1.327 * s, 1.56, 5.46, 0.445, 3.12, 0.6, red)
    solid(1.327 * s, 5.46, 0.445, 0.6)
    box(1.083 * s, 1.415, 5.28, 0.086, 2.83, 0.19, frame)
    box(0.037 * s, 1.364, 5.29, 0.074, 2.71, 0.134, frame)
    box(0.55 * s, 1.41, 5.28, 0.986, 2.57, 0.025, '#98c4cc', 'glass')
    box(0.551 * s, 0.127, 5.27, 1.04, 0.204, 0.146, frame)
    box(0.551 * s, 2.68, 5.27, 1.04, 0.12, 0.146, frame)
    box(0.551 * s, 1.024, 5.152, 1, 0.069, 0.058, '#4d4949', 'metal')
    box(0.62 * s, 2.56, 5.17, 0.33, 0.099, 0.087, metal, 'metal')
    box(1.324 * s, 1.02, 5.139, 0.061, 0.11, 0.039, metal, 'metal')
    for (const y of [0.34, 1.36, 2.38]) box(1.096 * s, y, 5.18, 0.037, 0.106, 0.059, metal, 'metal')
  }
  box(0, 2.97, 5.45, 3.1, 0.342, 0.6, red)
  box(0, 2.76, 5.26, 2.23, 0.13, 0.18, frame)
  panel(
    0,
    3.34,
    5.17,
    0.44,
    0.158,
    painted(384, 136, (c, w, h) => {
      c.fillStyle = '#102219'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#7dfa88'
      c.font = 'bold 110px sans-serif'
      c.fillText('EXIT', 68, 109)
    }),
    pi,
  )
  box(-0.04, 0.009, 4.37, 2.04, 0.018, 1.53, '#aa1124')
  box(1.04, 0.009, 1.63, 0.949, 0.018, 3.52, '#1e2228')
  panel(
    1.05,
    0.019,
    2.6,
    1.3,
    0.317,
    painted(614, 145, (c, w, h) => {
      c.fillStyle = '#1e2228'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f18529'
      c.font = 'bold 124px sans-serif'
      c.fillText('Caltech', 77, 118)
    }),
    pi / 2,
    -pi / 2,
  )
  // Exposed ducts with collars, drops, diffuser rings and suspended strips.
  for (const x of [-2.15, 0.91, 3.29]) {
    drum(x, 3.836, -8.18, 0.453, 27.24, 0.453, '#48474b', 'matte', 0, pi / 2)
    for (let j = 0; j < 17; j++)
      drum(x, 3.836, 4.69 - j * 1.52, 0.468, 0.028, 0.468, '#39383b', 'matte', 0, pi / 2)
  }
  for (let j = 0; j < 11; j++) {
    const z = 4.45 - j * 2.42
    box(1.09, 3.96, z, 8.76, 0.4, 0.19, dark)
    box(1.09, 3.747, z, 8.76, 0.038, 0.32, '#393939')
    drum(1.18, 3.71, z, 0.027, 8.8, 0.027, '#922e28', 'matte', 0, 0, pi / 2)
    for (const x of [-1.29, 1.97]) {
      if (x > 0 && j < 3) continue
      for (const s of [-1, 1]) drum(x + s * 0.96, 3.76, z, 0.009, 0.9, 0.009, metal)
      box(x, 3.321, z, 2.21, 0.12, 0.109, '#d9d7d1')
      box(x, 3.255, z, 2.18, 0.017, 0.099, '#fff5e4', 'light')
    }
    const x = j % 2 ? -2.44 : 0.13
    drum(x, 3.66, z - 1.09, 0.38, 0.67, 0.38, '#3f4146')
    for (let i = 0; i < 4; i++) {
      drum(
        x,
        3.352 - i * 0.036,
        z - 1.09,
        0.81 - 0.153 * i,
        0.038,
        0.81 - 0.153 * i,
        i % 2 ? '#9c9b99' : '#dededc',
        'metal',
      )
    }
  }
  // Floor-to-ceiling transmittance is approximate. Keep the adjacent room
  // opaque where the public photos stop.
  for (let j = 0; j < 4; j++) {
    const z = 3.95 - j * 1.98
    box(9.63, 3.08, z, 3.33, 0.12, 0.135, white)
    box(9.63, 3.01, z, 3.29, 0.023, 0.12, '#fff8df', 'light')
  }
}

function seating({ box, drum, oval, solid, contact, seats, random }) {
  function chair(x, z, side, high = false) {
    const h = high ? 0.744 : 0.437
    const color = high ? '#f2ede7' : oak
    solid(x, z, 0.482, 0.472, false)
    contact(x, z, 0.415, 0.413, 0.19)
    for (const s of [-1, 1])
      for (const r of [-1, 1]) {
        drum(
          x + s * 0.182,
          h / 2,
          z + r * 0.181,
          0.036,
          h,
          0.036,
          high ? metal : '#935c31',
          'matte',
          0,
          r * 0.089,
          -s * 0.081,
        )
        contact(x + s * 0.202, z + r * 0.204, 0.061, 0.061, 0.71)
      }
    if (high) box(x - side * 0.2, 0.29, z, 0.034, 0.039, 0.414, metal)
    box(x, h, z, 0.451, 0.047, 0.449, color, 'matte', 0, 0, side * 0.021)
    for (const s of [-1, 1])
      box(
        x + side * 0.193,
        h + 0.139,
        z + s * 0.163,
        0.032,
        0.29,
        0.034,
        color,
        'matte',
        0,
        0,
        -side * 0.132,
      )
    box(x + side * 0.226, h + 0.292, z, 0.041, 0.283, 0.427, color, 'matte', 0, 0, -side * 0.13)
    oval(x + side * 0.24, h + 0.424, z, 0.041, 0.089, 0.427, color)
    for (const s of [-1, 1])
      box(
        x + side * 0.19,
        h + 0.29,
        z + s * 0.216,
        0.048,
        0.257,
        0.064,
        color,
        'matte',
        s * side * 0.28,
        0,
        -side * 0.13,
      )
  }
  // Long live-edge slab against the east window bank.
  solid(-1.94, 0.12, 0.91, 6.33, false)
  contact(-1.94, 0.12, 0.965, 6.33, 0.25)
  box(-1.94, 0.737, 0.12, 0.89, 0.087, 6.33, '#ae825d', 'wood')
  for (let i = 0; i < 64; i++)
    for (const s of [-1, 1]) {
      box(
        -1.94 + s * (0.443 + random() * 0.014),
        0.737,
        -3 + i * 0.0988,
        0.042,
        0.078,
        0.103,
        '#916441',
        'wood',
      )
    }
  for (const z of [-2.49, 0.12, 2.72]) {
    box(-1.94, 0.345, z, 0.7, 0.69, 0.091, '#493529')
    box(-1.94, 0.065, z, 0.77, 0.091, 0.15, '#392c27')
  }
  for (let j = 0; j < 9; j++) {
    const z = -2.67 + j * 0.69
    for (const s of [-1, 1]) {
      const x = -1.94 + s * (0.697 + random() * 0.052)
      chair(x, z, s)
      if (s > 0) seats.push({ x, z, y: 1.22, yaw: -pi / 2 })
    }
    drum(-1.94, 0.797, z, 0.076, 0.026, 0.076, metal, 'metal')
    drum(-1.94, 0.934, z, 0.011, 0.275, 0.011, metal, 'metal')
    oval(-1.94, 1.08, z, 0.042, 0.042, 0.042, metal, 'metal')
  }
  // Round tables and taller study tables along the glass.
  for (const z of [-4.69, -7.12, -13.46, -16.18, -19.12]) {
    const high = z < -10,
      h = high ? 1.049 : 0.761,
      x = -1.708
    solid(x, z, 1.17, high ? 1.87 : 1.16)
    if (high) box(x, h, z, 1.071, 0.063, 1.87, '#996948', 'wood')
    else drum(x, h, z, 1.16, 0.054, 1.16, '#fffafa')
    drum(x, h / 2, z, 0.099, h, 0.099, metal, 'metal')
    drum(x, 0.037, z, 0.644, 0.063, 0.644, metal, 'metal')
    for (const s of [-1, 1]) for (const dz of [-0.338, 0.338]) chair(x + s * 0.745, z + dz, s, high)
  }
  for (const [z, color] of [
    [-7.32, '#b6afa8'],
    [-13.23, '#627e9b'],
    [-17.9, '#547598'],
  ]) {
    for (let j = -2; j <= 2; j++) {
      const cz = z + j * 0.73
      solid(0.92, cz, 0.848, 0.727, false)
      contact(0.92, cz, 0.78, 0.72, 0.63)
      box(0.92, 0.28, cz, 0.813, 0.287, 0.721, color)
      box(0.64, 0.59, cz, 0.19, 0.502, 0.722, j % 3 ? color : '#b2b7b8', 'matte', 0, 0, 0.096)
      box(0.989, 0.439, cz, 0.669, 0.097, 0.713, j % 3 ? color : '#b2b7b8')
      for (const s of [-1, 1])
        for (const r of [-1, 1])
          drum(0.92 + s * 0.316, 0.073, cz + r * 0.29, 0.033, 0.146, 0.033, metal)
      seats.push({ x: 1.04, z: cz, y: 1.21, yaw: pi / 2 })
    }
    for (const s of [-1, 1]) {
      const cz = z + s * 0.86
      solid(2.19, cz, 0.93, 0.93)
      drum(2.19, 0.521, cz, 0.949, 0.05, 0.949, s < 0 ? white : '#ae794c')
      drum(2.19, 0.258, cz, 0.063, 0.517, 0.063, '#46464a')
      drum(2.19, 0.044, cz, 0.392, 0.044, 0.392, '#46464a')
      solid(3.097, cz, 0.512, 0.512)
      drum(3.097, 0.235, cz, 0.526, 0.453, 0.526, s > 0 ? '#b93737' : '#35486e')
    }
  }
  // Low counter against the lounge wall, with a bank of pumps.
  solid(5.44, -4.14, 0.645, 2.41)
  box(5.44, 0.47, -4.14, 0.645, 0.935, 2.41, metal, 'metal')
  box(5.44, 0.96, -4.14, 0.684, 0.065, 2.43, dark)
  for (const z of [-3.27, -3.65]) {
    drum(5.46, 1.204, z, 0.327, 0.423, 0.327, metal, 'metal')
    drum(5.46, 1.422, z, 0.341, 0.079, 0.341, dark)
    box(5.274, 1.17, z, 0.134, 0.084, 0.051, dark)
  }
  for (let j = 0; j < 7; j++) {
    const z = -5.12 + 0.17 * j
    drum(5.51, 1.155, z, 0.131, 0.329, 0.131, ['#9c4928', '#421f14', '#bd7636'][j % 3])
    drum(5.51, 1.174, z, 0.134, 0.16, 0.134, white)
    box(5.48, 1.38, z, 0.033, 0.126, 0.023, dark)
    box(5.44, 1.443, z, 0.11, 0.028, 0.03, metal)
  }
}

// The FPDC lobby shows rotating art on easels. These small abstract
// prints are original placeholders for that changing exhibition.
function exhibits({ panel, box, drum, solid, random }) {
  const colors = ['#cc754e', '#8db5c1', '#214e54', '#396682', '#caa050', '#59855a']
  const artwork = painted(1536, 264, (c, w, h) => {
    for (const [i, tint] of colors.entries()) {
      const x = i * 256
      c.fillStyle = tint
      c.fillRect(x + 8, 0, 240, h)
      for (let j = 0; j < 50; j++) {
        c.fillStyle = j % 2 ? '#fff6de55' : '#17254255'
        c.beginPath()
        c.arc(x + 35 + random() * 180, 36 + random() * 186, random() * 25, 0, 2 * pi)
        c.fill()
      }
      c.fillStyle = '#fffaef'
      c.fillRect(x + 18, 238, 55, 18)
    }
  })
  panel(5.43, 1.54, -10.4, 5.82, 1, artwork, -pi / 2)
  for (let i = 0; i < 6; i++) {
    const z = -12.825 + i * 0.97
    solid(5.47, z, 0.48, 0.83)
    for (const s of [-1, 1])
      box(5.478, 1.065, z + s * 0.178, 0.036, 2.18, 0.035, dark, 'matte', 0, s * 0.158)
    box(5.437, 1.028, z, 0.053, 0.037, 0.945, dark)
  }
  // Lounge display and a shallow stair reveal at the far end.
  box(5.751, 1.49, -16.62, 0.091, 1.12, 2.46, dark)
  panel(
    5.7,
    1.49,
    -16.62,
    2.41,
    1.06,
    painted(768, 338, (c, w, h) => {
      c.fillStyle = '#142441'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ede3b8'
      for (let i = 0; i < 140; i++) c.fillRect(random() * w, random() * h, 2, 2)
      c.fillStyle = '#ab7051'
      c.beginPath()
      c.arc(625, 277, 204, 0, 2 * pi)
      c.fill()
      c.fillStyle = '#fff9ee'
      c.font = 'bold 54px sans-serif'
      c.fillText('InSight', 45, 103)
    }),
    -pi / 2,
  )
  solid(2.29, -20.95, 4.49, 1.68)
  for (let i = 0; i < 16; i++) {
    const x = 4.28 - i * 0.267
    box(x, 0.18 + i * 0.176, -21, 0.275, 0.086, 1.54, '#989895')
    if (!(i % 2)) drum(x, 0.66 + i * 0.176, -20.25, 0.035, 1, 0.035, metal)
  }
  box(2.28, 2.49, -20.24, 5.14, 0.05, 0.06, metal, 'metal', 0, 0, -0.58)
  for (const z of [-2.09, 0.29, 2.302]) {
    drum(-1.66, 0.862, z, 0.091, 0.154, 0.091, '#e4decc')
    drum(-1.66, 0.941, z, 0.096, 0.013, 0.096, dark)
    box(-1.69, 0.806, z + 0.179, 0.234, 0.028, 0.173, '#244d68', 'matte', 0.21)
    box(-1.69, 0.818, z + 0.179, 0.219, 0.01, 0.16, '#ded5be', 'matte', 0.21)
  }
}

function baristas(scene) {
  const staff = figures(scene, 2)
  staff.begin()
  const uniform = {
    shirt: 0x352e2d,
    pants: 0x31353b,
    hair: 0x211c19,
    skin: 0xb87757,
    id: 3,
    size: 0.99,
  }
  staff.draw(uniform, 2.866, 0, 1.57, -1.52, 0, true)
  staff.draw(
    { ...uniform, id: 5, long: true, size: 0.965, skin: 0xdaa176 },
    4.477,
    0,
    -0.58,
    -0.917,
    0,
    true,
  )
  staff.finish()
}

function courtyard({ box, drum, cone, oval, random }) {
  // Reduced courtyard scenery for parallax. Positions use the campus datum.
  box(-11, -0.14, -4, 47, 0.23, 57, '#dad2be')
  box(1, -0.037, 18, 27, 0.07, 15, '#879a50')
  for (let i = 0; i < 20; i++) box(-17 + i * 1.53, -0.021, -6, 0.022, 0.025, 29, '#978c7e')
  for (let i = 0; i < 20; i++) box(-10, -0.021, 6 - i * 1.53, 14, 0.024, 0.018, '#978c7e')
  for (const [east, south] of [
    [136.7, 31],
    [142, 33.2],
    [138.2, 36.6],
    [143, 39.5],
    [142.2, 46.6],
    [147, 45.45],
  ]) {
    const x = 130.2 - east,
      z = 30.93 - south
    drum(x, 1.21, z, 0.054, 2.43, 0.054, '#735038')
    drum(x, 0.738, z, 1.38, 0.071, 1.38, '#ac734a')
    cone(x, 2.38, z, 3.19, 0.324, 3.19, '#dd3724')
    cone(x, 2.61, z, 2.53, 0.171, 2.53, '#ed422b')
    for (const s of [-1, 1])
      for (const d of [-0.53, 0.53]) {
        box(x + s * 0.826, 0.45, z + d, 0.469, 0.052, 0.45, '#ad7649')
        box(x + s * 1.05, 0.69, z + d, 0.051, 0.481, 0.461, '#b6874e')
        for (const a of [-1, 1])
          box(x + s * 0.826, 0.225, z + d + a * 0.188, 0.435, 0.449, 0.05, '#9d6e45')
      }
  }
  for (const [x, z] of [
    [-3.8, 12],
    [3.1, 16],
    [8.91, 13],
    [-10.91, 8],
    [-15, -2],
    [-18, -11],
    [-22, 14],
  ]) {
    drum(x, 3.27, z, 0.39, 6.56, 0.39, '#716356')
    for (let i = 0; i < 32; i++)
      oval(
        x + random() * 5 - 2.5,
        4.22 + random() * 4,
        z + random() * 5 - 2.5,
        2.63,
        1.89,
        2.42,
        ['#567736', '#889941', '#436733', '#709342'][i % 4],
      )
  }
  for (let k = 0; k < 15; k++) {
    const x = 5 + random() * 7,
      z = 9 + random() * 3
    oval(x, 0.47, z, 0.97, 0.91, 1.46, k % 2 ? '#50683b' : '#768941')
  }
  for (const [x, z] of [
    [-2.41, 13.1],
    [4.8, 15.3],
    [-14.7, 4.5],
  ]) {
    drum(x, 1.67, z, 0.115, 3.37, 0.115, dark)
    drum(x, 3.367, z, 0.47, 0.137, 0.47, '#fff2ca', 'light')
    drum(x, 3.47, z, 0.51, 0.105, 0.51, dark)
  }
  box(0, 5.1, 28, 51, 10.2, 4, '#d6c7aa')
  box(-25, 4, 1, 6, 8, 57, '#e6d7bc')
  for (let j = -7; j <= 7; j++)
    for (const y of [1.68, 5.11]) {
      box(j * 3.2, y, 25.89, 2.52, 2.78, 0.17, '#42555c')
      box(-21.92, y, j * 3.27, 0.2, 2.57, 2.52, '#435b69')
    }
}

export function redDoor() {
  const kit = roomKit(51),
    { scene, blocked, seats, dispose } = kit
  shell(kit)
  market(kit)
  seating(kit)
  exhibits(kit)
  baristas(scene)
  kit.finish()
  courtyard(kit)
  const outside = kit.finish()
  const floor = polishedFloor(kit, -3.32, -22, 15.08, 27.41)
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 82)
  const sky = new T.HemisphereLight(0xf6f7ff, 0xdbcbbd, 2.11)
  const fill = new T.DirectionalLight(0xffedd1, 1)
  fill.position.set(-8, 7, 5)
  const sun = new T.DirectionalLight(0xffeacb, 1)
  const counter = new T.PointLight(0xffebcf, 5, 8, 1.5)
  counter.position.set(1.58, 2.56, 1.15)
  const lounge = new T.PointLight(0xffebcd, 6, 13, 1.4)
  lounge.position.set(1.1, 2.94, -9.9)
  scene.add(sky, fill, sun, counter, lounge)
  scene.background = new T.Color()
  scene.fog = new T.Fog(0xcddbe1, 15, 55)
  function light(day, low, dir = [0, 1, 0]) {
    floor(day, low, dir)
    for (const mat of outside)
      mat.color.setRGB(0.035 + day * 1.39, 0.061 + day * 1.39, 0.123 + day * 1.36)
    sky.intensity = 1.09 + 0.79 * day
    fill.intensity = 0.16 + day * 1.18
    sun.position.set(-dir[0],dir[1],-dir[2])
    sun.intensity = day * .76 * T.MathUtils.smoothstep(dir[0],0,.54)
    counter.intensity = 5.9 - 2.55 * day
    lounge.intensity = 7 - 1.8 * day
    scene.background.set('#142639').lerp(new T.Color('#b7dff7'), day)
    scene.fog.color.copy(scene.background)
  }
  light(1, false)
  return {
    scene,
    cam,
    seats,
    light,
    dispose,
    cafe: cafe(seats),
    start: 4.48,
    exit: 4.91,
    blocked: (x, z) =>
      x < -2.99 || x > 11.37 || z > 5.11 || z < -21.59 || (x > 5.57 && z < -2.44) || blocked(x, z),
  }
}
