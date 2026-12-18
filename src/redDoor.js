import { patioTrees, terraceIndoor } from './terrace'
import * as T from 'three'
import { roomKit, painted, polishedFloor, counterProbe } from './roomKit'
import { figures } from './people'
import { cafe } from './cafe'
import { market, menu } from './market'
import { serviceLine, storeLobby } from './storeLobby'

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
  box(5.92, 2.12, -8.409, 0.2, 4.24, 11.274, white)
  box(5.79, 0.08, -8.401, 0.075, 0.16, 11.28, dark)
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
    if (j !== 18) box(-3.295, 2.1, z, 0.181, 4.2, 0.058, frame)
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
  const patrons = []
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
      else if (j === 1 || j === 6) patrons.push([x, z, pi / 2, 0.461])
    }
    drum(-1.94, 0.797, z, 0.076, 0.026, 0.076, metal, 'metal')
    drum(-1.94, 0.934, z, 0.011, 0.275, 0.011, metal, 'metal')
    oval(-1.94, 1.08, z, 0.042, 0.042, 0.042, metal, 'metal')
  }
  // Round tables and taller study tables along the glass.
  for (const [i, z] of [-4.69, -7.12, -10.12, -13.46, -16.18, -18.43].entries()) {
    const high = z < -11,
      h = high ? 1.049 : 0.761,
      x = high ? -1.708 : -1.65 + 0.097 * Math.sin(2 * i)
    solid(x, z, 1.17, high ? 1.87 : 1.16)
    if (high) box(x, h, z, 1.071, 0.063, 1.87, '#996948', 'wood')
    else drum(x, h, z, 1.16, 0.054, 1.16, '#fffafa')
    drum(x, h / 2, z, 0.099, h, 0.099, metal, 'metal')
    drum(x, 0.037, z, 0.644, 0.063, 0.644, metal, 'metal')
    for (const s of [-1, 1])
      for (const dz of [-0.338, 0.338]) {
        chair(x + s * 0.745, z + dz, s, high)
        if (dz > 0 && ((s === -1 && i % 2 === 0) || (s === 1 && i === 2)))
          patrons.push([x + s * 0.745, z + dz, (-s * pi) / 2, high ? 0.768 : 0.461])
      }
  }
  // A second staggered row sits directly beside the backless queue seats.
  for (const z of [-6.19, -9.186]) {
    const x = z < -7 ? 0.997 : 1.097
    solid(x, z, 0.974, 0.974)
    drum(x, 0.745, z, 0.981, 0.045, 0.981, '#f3ebe3')
    drum(x, 0.367, z, 0.094, 0.733, 0.094, '#58585d', 'metal')
    drum(x, 0.035, z, 0.588, 0.059, 0.588, '#65636a', 'metal')
    for (const s of [-1, 1]) {
      const cz = z + s * 0.717
      solid(x, cz, 0.457, 0.46)
      box(x, 0.449, cz, 0.447, 0.042, 0.452, '#a57954', 'wood')
      box(x, 0.726, cz + s * 0.219, 0.422, 0.295, 0.042, '#a5724c', 'wood', 0, s * 0.094)
      for (const r of [-1, 1]) {
        box(
          x + r * 0.187,
          0.359,
          cz + s * 0.197,
          0.031,
          0.696,
          0.03,
          '#323032',
          'metal',
          0,
          s * 0.067,
        )
        box(
          x + r * 0.187,
          0.215,
          cz - s * 0.164,
          0.03,
          0.432,
          0.031,
          '#323032',
          'metal',
          0,
          -s * 0.084,
        )
      }
      if (s < 0) patrons.push([x, cz, 0, 0.47])
      else seats.push({ x, z: cz, y: 1.22, yaw: 0 })
    }
    drum(x - 0.124, 0.841, z + 0.149, 0.083, 0.152, 0.083, '#f5f0e5')
    drum(x - 0.124, 0.921, z + 0.149, 0.086, 0.014, 0.086, dark)
    box(x, 0.776, z - 0.134, 0.362, 0.015, 0.251, '#46474a', 'metal')
    box(x, 0.878, z - 0.024, 0.351, 0.209, 0.015, '#78797c', 'metal', 0, 0.244)
    box(x, 0.879, z - 0.032, 0.325, 0.182, 0.013, '#486989', 'matte', 0, 0.244)
  }
  for (const [z, color] of [
    [-13.23, '#627e9b'],
    [-17.9, '#547598'],
  ]) {
    for (let j = z === -13.23 ? -1 : -2; j <= 2; j++) {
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
  solid(5.44, -4.99, 0.645, 2.34)
  box(5.44, 0.47, -4.99, 0.645, 0.935, 2.34, metal, 'metal')
  box(5.44, 0.96, -4.99, 0.684, 0.065, 2.36, dark)
  for (const z of [-4.12, -4.5]) {
    drum(5.46, 1.204, z, 0.327, 0.423, 0.327, metal, 'metal')
    drum(5.46, 1.422, z, 0.341, 0.079, 0.341, dark)
    box(5.274, 1.17, z, 0.134, 0.084, 0.051, dark)
  }
  for (let j = 0; j < 7; j++) {
    const z = -5.97 + 0.17 * j
    drum(5.51, 1.155, z, 0.131, 0.329, 0.131, ['#9c4928', '#421f14', '#bd7636'][j % 3])
    drum(5.51, 1.174, z, 0.134, 0.16, 0.134, white)
    box(5.48, 1.38, z, 0.033, 0.126, 0.023, dark)
    box(5.44, 1.443, z, 0.11, 0.028, 0.03, metal)
  }
  return patrons
}

function studyDetails({ box, drum }) {
  for (const z of [-2.09, 0.29, 2.302]) {
    drum(-1.66, 0.862, z, 0.091, 0.154, 0.091, '#e4decc')
    drum(-1.66, 0.941, z, 0.096, 0.013, 0.096, dark)
    box(-1.69, 0.806, z + 0.179, 0.234, 0.028, 0.173, '#244d68', 'matte', 0.21)
    box(-1.69, 0.818, z + 0.179, 0.219, 0.01, 0.16, '#ded5be', 'matte', 0.21)
  }
}

function cafeFigures(scene, patrons) {
  const staff = figures(scene, 2 + patrons.length)
  const uniform = {
    shirt: 0x352e2d,
    pants: 0x31353b,
    hair: 0x211c19,
    skin: 0xb87757,
    id: 3,
    size: 0.99,
    stationary: true,
    serving: true,
  }
  let lastCount
  return (day) => {
    const count = day > 0.63 ? patrons.length : day > 0.2 ? 5 : 3
    if (count === lastCount) return
    lastCount = count
    staff.begin()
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
    for (let j = 0; j < count; j++) {
      const [x, z, yaw, seatHeight] = patrons[j]
      staff.draw(
        {
          id: j + 9,
          seatHeight,
          size: 0.945 + 0.032 * (j % 4),
          long: j % 3 === 1,
          shirt: [0x305675, 0x974536, 0x7e8b73, 0x453e39, 0xbbaa83, 0x343842][j % 6],
          pants: 0x373744,
          skin: [0xbb795b, 0xdca98d, 0x92562f, 0xeac29d][j % 4],
          hair: [0x241c1b, 0x473325, 0x271f20, 0x91643b][j % 4],
        },
        x,
        0,
        z,
        yaw,
        0,
        true,
      )
    }
    staff.finish(true)
  }
}

function courtyard({ box, drum, cone, oval, random }) {
  // Reduced courtyard scenery for parallax. Positions use the campus datum.
  box(-11, -0.14, -4, 47, 0.23, 57, '#dad2be')
  box(1, -0.037, 18, 27, 0.07, 15, '#879a50')
  for (let i = 0; i < 20; i++) box(-17 + i * 1.53, -0.021, -6, 0.022, 0.025, 29, '#978c7e')
  for (let i = 0; i < 20; i++) box(-10, -0.021, 6 - i * 1.53, 14, 0.024, 0.018, '#978c7e')
  terraceIndoor({ box, drum, cone })
  for (const [x, z] of [
    [-3.8, 12],
    [3.1, 16],
    [8.91, 13],
    [-10.91, 8],
    ...patioTrees.map(([x, z]) => [130.2 - x, 30.93 - z]),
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
  box(-4.35, 3.918, -29.43, 12.48, 0.12, 14.84, '#ae815a', 'wood')
  box(-4.35, -0.072, -29.43, 12.48, 0.124, 14.84, '#c7bdab')
  for (const x of [-8.3, -4.93, -1.21])
    for (const z of [-23.78, -27.42, -32.18, -35.1])
      box(x, 3.831, z, 1.052, 0.08, 0.157, '#fceada', 'light')
  box(-11.16, 1.94, -29.43, 1.23, 4.1, 15.04, '#a99c94')
  box(7.4, 3.32, -52.84, 48, 7.12, 3.41, '#cbbe9f')
  box(0, -0.28, -45, 44, 0.18, 24, '#879855')
  for (let j = 0; j < 10; j++) {
    const x = -20 + j * 4
    box(x, 1.59, -51.07, 2.93, 3.06, 0.198, '#3a4951')
    drum(x, 3.74, -42, 0.313, 7.54, 0.327, '#58453c')
    for (let k = 0; k < 14; k++)
      oval(
        x + random() * 3 - 1.5,
        4.65 + random() * 3,
        -42 + random() * 3,
        2.14,
        1.986,
        2.46,
        k % 2 ? '#686c34' : '#5b8138',
      )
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
  const patrons = seating(kit)
  studyDetails(kit)
  serviceLine(kit, menu)
  storeLobby(kit)
  const model = kit.assembly
  const people = cafeFigures(model, patrons)
  const finishes = kit.finish()
  const scenery = new T.Group()
  scene.add(scenery)
  courtyard(kit)
  const outside = kit.finish(scenery)
  scenery.traverse((o) => o.layers.set(2))
  const floor = polishedFloor(kit, -3.32, -22, 15.08, 27.41)
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 82)
  // The low resolution floor reflection always uses the local scenery.
  cam.layers.enable(2)
  floor.mirror.getReflectionCamera(cam).layers.enable(2)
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
  const probe = counterProbe(scene, finishes, floor.dry)
  function light(day, low, dir = [0, 1, 0], renderer) {
    people(day)
    floor.update(day, low, dir)
    for (const mat of outside)
      mat.color.setRGB(0.035 + day * 1.39, 0.061 + day * 1.39, 0.123 + day * 1.36)
    sky.intensity = 1.03 + 0.53 * day
    fill.intensity = 0.13 + day * 1.15
    sun.position.set(-dir[0], dir[1], -dir[2])
    sun.intensity = day * 0.76 * T.MathUtils.smoothstep(dir[0], 0, 0.54)
    counter.intensity = 5.9 - 2.55 * day
    lounge.intensity = 7 - 1.8 * day
    scene.background.set('#142639').lerp(new T.Color('#b7dff7'), day)
    scene.fog.color.copy(scene.background)
    probe.update(renderer, day, low)
  }
  light(1, false)
  return {
    scene,
    model,
    // Daylight through the glass is dimmer than direct outdoor light.
    windowLight(day) {
      people(day)
      probe.clear()
      for (const mat of finishes) {
        if (mat.isMeshBasicMaterial) continue
        mat.color.setScalar(0.52 + day * 0.105)
        mat.emissive.setRGB(0.178, 0.127, 0.078).multiplyScalar(1 - day)
      }
    },
    reset() {
      this.cafe = cafe(seats)
      for (const mat of finishes) {
        mat.color.setScalar(1)
        mat.emissive?.setScalar(0)
      }
    },
    cam,
    seats,
    light,
    dispose() {
      probe.dispose()
      dispose()
    },
    cafe: cafe(seats),
    get seating() {
      return this.cafe
    },
    start: 4.48,
    exit: 4.91,
    blocked: (x, z) =>
      x < -2.99 ||
      x > 11.37 ||
      z > 5.11 ||
      z < -21.59 ||
      (x > 5.57 && z < -2.44 && z > -14.31) ||
      (x > 10.23 && z <= -14.31) ||
      blocked(x, z),
  }
}
