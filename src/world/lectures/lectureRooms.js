import { noyesFront, karmanFront, karmanDivider, broadDoor } from './lectureFittings'
import { gardenWindow, cream, sides, steel, pool } from '../../interiors/roomDetails'
import { painted } from '../../interiors/roomKit'
import { surface } from '../../interiors/roomSurface'
import { lectureTiers, lectureBend, lectureHeight } from './lectureTiers'
import * as T from 'three'

const pi = Math.PI,
  black = '#202027',
  oak = '#a1603d'

const fabrics = {
  '046': '#29282a',
  '072': '#37383a',
  '074': '#2c95bb',
  '076': '#bbb9b3',
  '077': '#654534',
  '096': '#803549',
}

// The aisles use the same grade as the rows. A row is split at the
// center to keep a navigable route even with a narrow phone viewport.
function rake(k, columns, color) {
  const { box, d, w } = k
  const { first, count, pitch, step } = lectureTiers[k.code]
  const back = k.rounded
  const upholstery = fabrics[k.code] ?? '#8c2035'
  const institute = k.code === '074'
  const bend = (x) => lectureBend(k.code, x)
  const rise = (z, x = 0) => lectureHeight(k.code, x, z)
  if (institute) {
    // Each tread joins its riser across the full width of the curved row.
    const deck = surface(48, 2 * count, (u, v, j, i) => {
      const x = 2 * w * (u - 0.5)
      const z = i === 2 * count ? d : first + Math.floor(i / 2) * pitch - bend(x)
      const y = Math.ceil(i / 2) * step
      const light = (Math.abs(x) < 0.72 || Math.abs(x) > 7.55 ? 1 : 0.71) * (i % 2 ? 1 : 0.63)
      return [x, y, z, [0.345 * light, 0.317 * light, 0.29 * light]]
    })
    const mesh = new T.Mesh(
      deck,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    )
    mesh.name = 'Institute · curved risers'
    k.assembly.add(mesh)
  }
  for (let i = 0; i < count; i++) {
    const z = first + (i + 0.5) * pitch,
      y = rise(z)
    if (!institute) box(0, y / 2, z, w * 2, y, pitch + 0.001, color)
    for (const s of [-1, 1]) {
      // Ten estimated curved rows with 206 seats in total.
      const n = columns + (institute ? Number(i >= 2) + Number(i >= 5) : 0)
      for (let j = 0; j < n; j++) {
        const x = s * (1.03 + j * 0.608)
        // BBB has long writing surfaces that wrap toward the lecturer.
        const arc = k.code === '076' ? x * x * 0.008 : bend(x)
        if (k.code === '076') {
          const tilt = x * 0.028
          box(x, y + 0.501, z - arc - 0.369, 0.63, 0.517, 0.092, '#53291c', 'wood', tilt)
          box(x, y + 0.772, z - arc - 0.36, 0.628, 0.076, 0.424, cream, 'matte', tilt)
          if (j % 3 === 0) box(x, y + 0.153, z - arc - 0.36, 0.047, 0.3, 0.046, steel)
        }
        if (institute) {
          const seat = k.fixture(x, z - arc, Math.atan(x * 0.028))
          seat.solid(0, 0, 0.608, 0.56, false)
          seat.box(0, y + 0.25, 0, 0.124, 0.5, 0.31, black)
          seat.box(0, y + 0.465, 0, 0.548, 0.149, 0.476, upholstery)
          seat.rounded(0, y + 0.722, 0.211, 0.545, 0.617, 0.103, upholstery, 'matte', 0, 0.11)
          seat.box(s * 0.285, y + 0.432, 0, 0.052, 0.526, 0.45, '#237999')
          seat.box(s * 0.285, y + 0.71, 0, 0.06, 0.039, 0.456, oak)
          if (j === 0 || j === n - 1) {
            const edge = j === 0 ? -s : s
            if (!j) seat.box(edge * 0.285, y + 0.432, 0, 0.064, 0.526, 0.45, '#247795')
            seat.box(edge * 0.325, y + 0.464, 0, 0.026, 0.047, 0.087, '#bcf5ff', 'light')
          }
        } else {
          box(x, y + 0.258, z - arc, 0.107, 0.506, 0.28, black)
          box(x, y + 0.45, z - arc, 0.55, 0.134, 0.46, upholstery)
          back(x, y + 0.717, z - arc + 0.204, 0.566, 0.611, 0.104, upholstery, 'matte', 0, 0.109)
          box(x + s * 0.285, y + 0.52, z - arc, 0.05, 0.36, 0.45, black)
          box(x + s * 0.285, y + 0.71, z - arc, 0.059, 0.04, 0.456, oak)
        }
        if (j === 0 || j === n - 1)
          k.seats.push({
            x,
            z: z - arc,
            y: y + 1.2,
            yaw: Math.atan2(-x, z - arc + d),
            pitch: institute ? Math.atan2(1.48 - y, Math.hypot(x, z - arc + d)) : -0.12,
          })
      }
      const width = n * 0.608
      if (k.code === '076') k.solid(s * (0.726 + width / 2), z - 0.36, width, 1.38, false)
      else if (!institute) k.solid(s * (0.726 + width / 2), z, width, 0.552, false)
      box(
        s * (w - 0.57),
        y + 0.012,
        z - pitch / 2 + 0.04 - bend(w - 0.57),
        1.1,
        0.02,
        0.038,
        '#efcd91',
        'light',
        institute ? s * 0.21 : 0,
      )
    }
  }
  const rest = d - first - count * pitch
  if (!institute) box(0, (step * count) / 2, d - rest / 2, w * 2, step * count, rest, color)
  return rise
}

const slates = new WeakMap()
function slate(k) {
  if (slates.has(k.assembly)) return slates.get(k.assembly)
  const map = painted(512, 256, (c, W, H) => {
    c.fillStyle = k.code === '046' ? '#262632' : '#44474b'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#e2e6e706' : '#22222308'
      c.fillRect(k.random() * W, k.random() * H, 3 + k.random() * 68, 2 + k.random() * 7)
    }
  })
  slates.set(k.assembly, map)
  return map
}

function blackboard(k, x, y, z, w, h) {
  const map = slate(k)
  const back = -k.d - .002
  k.box(x, y, (z + .031 + back) / 2, w + 0.068, h + 0.063, z + .031 - back, black)
  k.panel(x, y, z + 0.036, w, h, map)
  k.box(x, y - h / 2, (z + .128 + back) / 2, w, 0.029, z + .128 - back, '#cdcbc0', 'metal')
}

function periodic(k) {
  const symbols = (
    'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn ' +
    'Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
  ).split(' ')
  const map = painted(1152, 640, (c) => {
    c.fillStyle = '#ece8e1'
    c.fillRect(0, 0, 1152, 640)
    let n = 0
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 18; col++) {
        if (row === 0 ? col > 0 && col < 17 : row < 3 && col > 1 && col < 12) continue
        const rare = row >= 5 && col === 2
        for (let j = 0; j < (rare ? 15 : 1); j++) {
          const x = (col + j) * 64,
            y = (rare ? row + 3 : row) * 64
          c.fillStyle = '#d3d2cb'
          c.fillRect(x, y, 62, 62)
          c.fillStyle = '#272528'
          c.font = '14px sans-serif'
          c.fillText(n + 1, x + 5, y + 15)
          c.font = 'bold 29px sans-serif'
          c.fillText(symbols[n++], x + 7, y + 46)
        }
      }
    }
  })
  k.panel(k.w - 0.06, 4.57, -3.35, 5.52, 3.07, map, -pi / 2)
}

// Caltech Filming's Institute views show the newer tiled video wall,
// flanking chalkboards and a portable table under the right-hand edge.
function instituteStage(k) {
  const { box, drum, solid, d, w, h, panel } = k
  const front = -d
  box(0, 2.68, front + 0.196, 6.46, 3.57, 0.13, '#292727')
  const screen = painted(768, 432, (c, width, height) => {
    const tint = c.createLinearGradient(0, 0, 0, height)
    tint.addColorStop(0, '#323439')
    tint.addColorStop(0.5, '#1c1f23')
    tint.addColorStop(1, '#11151a')
    c.fillStyle = tint
    c.fillRect(0, 0, width, height)
    for (let i = 1; i < 3; i++) {
      pool(c, (i * width) / 3, 0, 95, 248, '#ccc8ba18')
      c.fillStyle = '#636463'
      c.fillRect(0, (i * height) / 3, width, 1)
      c.fillStyle = '#333436'
      c.fillRect((i * width) / 3, 0, 1, height)
    }
  })
  panel(0, 2.68, front + 0.266, 6.19, 3.32, screen)
  box(0, 4.53, front + 0.287, 6.33, 0.106, 0.132, steel, 'metal')
  box(0, 0.88, front + 0.253, 13.66, 0.049, 0.29, '#9e7458', 'wood')
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.601
    box(x, 0.432, front + 0.158, 1.585, 0.731, 0.044, '#b36e49', 'wood')
    box(x, 5.11, front + 0.178, 1.582, 0.985, 0.069, '#934d32', 'wood')
    for (const edge of [-1, 1]) {
      box(x, 0.428 + edge * 0.331, front + 0.199, 1.54, 0.032, 0.036, '#b88058')
      box(x + edge * 0.753, 5.11, front + 0.227, 0.051, 0.974, 0.04, '#b06f48')
    }
  }
  for (const x of [-2.5, -0.42, 0.18, 1.09, 2.87]) {
    box(x, 0.622, front + 0.21, 0.166, 0.117, 0.038, '#dfd4bd')
    box(x, 0.622, front + 0.231, 0.087, 0.06, 0.014, steel)
  }
  for (const x of [-2.78, 2.94, 3.21, 5.86]) {
    box(x, 0.925, front + 0.261, 0.17, 0.046, 0.093, '#d8d1c0')
    box(x, 0.962, front + 0.261, 0.17, 0.028, 0.093, steel)
  }
  box(2.06, 0.772, -6.72, 1.39, 0.054, 0.714, '#eeeae3')
  solid(2.06, -6.72, 1.39, 0.714)
  for (const s of [-1, 1]) {
    const x = 2.06 + s * 0.573
    box(x, 0.419, -6.72, 0.061, 0.68, 0.062, steel, 'metal')
    box(x, 0.094, -6.72, 0.09, 0.084, 0.698, steel, 'metal')
    for (const t of [-1, 1]) drum(x, 0.043, -6.72 + t * 0.29, 0.096, 0.068, 0.096, black)
    box(7.04 * s, 0.975, front + 0.462, 2.31, 0.058, 0.073, oak, 'wood')
    box(7.04 * s, 0.975, front + 0.294, 2.31, 0.034, 0.19, steel, 'metal')
    box((w - 0.092) * s, 2.05, 0.1, 0.108, 0.09, 10.42, oak, 'wood', 0, -0.202)
  }
  box(-3.79, 1.27, -5.85, 0.892, 0.074, 0.842, '#8a533a', 'wood')
  box(-3.783, 1.325, -5.85, 0.531, 0.039, 0.389, '#28232a')
  drum(-3.54, 1.473, -6.03, 0.027, 0.299, 0.027, black, 'matte', 0, -0.29)
  // Fixed pools from the coffer lights, baked into the side wall panels.
  const wall = painted(768, 320, (c, width, height) => {
    const tint = c.createLinearGradient(0, 0, 0, height)
    tint.addColorStop(0, '#746e70')
    tint.addColorStop(0.24, '#aca5a0')
    tint.addColorStop(1, '#737074')
    c.fillStyle = tint
    c.fillRect(0, 0, width, height)
    for (let i = 0; i < 5; i++) {
      pool(c, 77 + i * 154, 84, 103, 72, '#fffbee9e')
      pool(c, 77 + i * 154, 189, 114, 116, '#fffce88f')
    }
  })
  for (const s of [-1, 1]) {
    panel(s * (w - 0.011), h / 2, 0, 2 * d, h, wall, (-s * pi) / 2)
    box(s * 4.46, 5.21, d - 0.035, 1.15, 0.62, 0.06, '#182a46', 'matte', 0, 0, s * 0.78)
    box(s * 5.42, 5.21, d - 0.035, 1.15, 0.62, 0.06, '#223144', 'matte', 0, 0, -s * 0.78)
    box(s * 6.28, 4.7, d - 0.032, 0.83, 0.51, 0.054, '#141f37', 'matte', 0, 0, s * 0.78)
  }
  drum(0, h - 0.576, -0.246, 0.16, 0.118, 0.16, black, 'matte', 0, pi / 2)
  drum(0, h - 0.576, -0.314, 0.111, 0.021, 0.111, '#7899ab', 'metal', 0, pi / 2)
}

export function lecture(k) {
  const { box, d, w, h } = k,
    noyes = k.code === '072'
  const rise = rake(k, noyes ? 8 : 9, '#817d78')
  box(0, 2.84, -d + 0.07, 2 * w, 5.68, 0.146, noyes ? '#cb8955' : '#925039', 'wood')
  if (noyes) {
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 3; j++) blackboard(k, i * 2.77, 1.52 + 1.62 * j, -d + 0.21, 2.64, 1.55)
    noyesFront(k)
    periodic(k)
    k.solid(0, -d + 1.66, 4.63, 0.97)
    k.rounded(0, 0.489, -d + 1.66, 4.6, 0.978, 0.858, '#c37545', 'wood')
    k.rounded(0, 1.014, -d + 1.66, 4.68, 0.092, 0.99, black)
  } else {
    instituteStage(k)
    for (const s of [-1, 1])
      for (let j = 0; j < 2; j++) blackboard(k, 5.07 * s, 1.82 + j * 1.74, -d + 0.18, 3.53, 1.68)
    k.solid(-3.79, -d + 1.85, 0.84, 0.78)
    box(-3.79, 0.63, -d + 1.85, 0.84, 1.26, 0.78, '#713e2a', 'wood')
    for (let i = -6; i <= 6; i++) box(i * 1.29, h - 0.122, 0, 0.092, 0.25, 2 * d, '#f5efe9')
    for (let i = -5; i <= 5; i++) box(0, h - 0.122, i * 1.416, 2 * w, 0.26, 0.092, '#f5efe9')
    box(0, h - 0.59, 0, 0.47, 0.23, 0.47, white)
    box(0, h - 0.26, 0, 0.04, 0.45, 0.04, black)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++)
      k.drum(i * 2.64, h - (noyes ? .029 : .28), 4.2 * j, 0.21, 0.078, 0.21, '#fff1d8', 'light')
  return { rise, spawn: { x: 0, z: d - 1.08, pitch: noyes ? -0.144 : -0.097 } }
}
const white = '#ede4da'

export function auditorium(k) {
  const { box, w, d, h, code } = k
  const bbb = code === '076',
    baxter = code === '077',
    broad = code === '096'
  const { count, step } = lectureTiers[code],
    base = count * step
  const rise = rake(k, baxter ? 10 : bbb ? 9 : 7, broad ? '#864534' : '#868480')
  const wall = bbb ? '#644333' : baxter ? '#c9ccad' : broad ? '#939194' : '#dcd7ce'
  for (let j = -7; j <= 7; j++) {
    box((j * w) / 7, h / 2, d - 0.03, w / 7 - 0.012, h, 0.059, wall, bbb ? 'wood' : 'matte')
    if (j % 2 === 0) box((j * w) / 7, h - 0.105, 0, 0.051, 0.179, 2 * d, bbb ? oak : cream)
  }
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const z = (d * (j - 2.5)) / 3
      box(s * (w - 0.047), h / 2, z, 0.089, h, d / 3 - 0.021, wall)
      box(s * w * 0.41, h - 0.13, z, w * 0.57, 0.078, 0.264, cream, 'light')
    }
    if (baxter || code === '046') {
      const center = baxter ? 0 : karmanDivider
      for (let j = 0; j < 2; j++)
        blackboard(k, center + s * w * 0.33, 1.48 + j * 1.19, -d + 0.15, w * (baxter ? .647 : .594), 1.129)
    }
  }
  if (baxter) {
    // The second screen is on the right when looking down the rake.
    for (const [x, y, width, height] of [
      [-0.81, 3.13, 5.25, 3.46],
      [4.04, 3.33, 2.41, 1.71],
    ]) {
      box(x, y, -d + 0.39, width + 0.117, height + 0.116, 0.105, black)
      box(x, y, -d + 0.452, width, height, 0.028, '#c4c4c2')
    }
    box(5.925, 1.137, -d + 0.24, 1.079, 2.274, 0.085, '#938975')
    box(5.925, 2.426, -d + 0.249, 0.437, 0.177, 0.096, '#edf8d7', 'light')
    gardenWindow(k, w - 0.124, -4.21, -pi / 2, 2.27, 1.264, 4.87, 1, cream, 1)
  } else if (code === '046') {
    karmanFront(k)
    // Von Kármán has a suspended projector and paired doors left of the boards.
    for (const s of sides) {
      box(-4.53 + s * 0.429, 1.086, -d + .074, 0.833, 2.172, .154, '#7d463b', 'wood')
      box(-4.53 + s * 0.094, 1.046, -d + .118, 0.038, 0.331, .241, steel, 'metal')
    }
    box(0, h - 0.218, -1.78, 0.047, 0.419, 0.047, steel)
    box(0, h - 0.523, -1.78, 0.568, 0.209, 0.447, cream)
    k.drum(0.152, h - 0.525, -2.004, 0.131, 0.074, 0.131, black, 'matte', 0, pi / 2)
    const sill = rise(-1.27 + 6.924 / 2) + .083
    gardenWindow(k, w - 0.124, -1.27, -pi / 2, 6.924, sill, h - 0.35, 4, cream)
  }
  if (bbb) {
    box(0, (base + h + 2.85) / 2, d - 0.343, 4.41, h - base - 2.85, 0.672, '#492518', 'wood')
    box(0, base + 3.334, d - 0.697, 2.93, 0.875, 0.07, black)
    box(0, base + 3.334, d - 0.74, 2.86, 0.816, 0.036, '#3c4344', 'metal')
    for (const s of sides) {
      box(s * 1.688, base + 1.425, d - 0.343, 1.034, 2.85, 0.672, '#492518', 'wood')
      box(s * 2.073, (base + h) / 2, d - 0.748, 0.16, h - base, 0.175, '#6e3926', 'wood')
      k.solid(s * 1.688, d - 0.343, 1.034, 0.672)
    }
  }
  if (broad) {
    // Looking out from the demonstration counter, the blue door and two
    // narrow window banks are on the right (local negative X).
    for (const s of sides) {
      gardenWindow(k, -w + 0.13, 1.247 + s * 1.063, pi / 2, 0.987, 1.067, 3.183, 3, steel, 4)
      box(s * 3.74, base + 1.062, d - 0.115, 1.73, 2.124, 0.127, '#433536', 'wood')
      box(s * 3.74, base + 2.273, d - 0.15, 0.367, 0.144, 0.138, '#7ad59a', 'light')
      k.drum(s * (w - 0.36), h - 0.321, 0, 0.417, 2 * d, 0.417, '#d1cbc2', 'metal', 0, pi / 2)
      for (let i = -2; i <= 2; i++)
        k.drum(s * (w - 0.36), h - 0.321, i * 2.67, 0.427, 0.039, 0.427, '#868484', 'metal', 0, pi / 2)
    }
    broadDoor(k)
    box(-1.9, 0.471, -d + 2.029, 2.464, 0.942, 0.84, '#4d4b47')
    box(-1.9, 0.968, -d + 2.029, 2.493, 0.064, 0.922, cream)
    box(-1.51, 1.12, -d + 2.029, 0.68, 0.229, 0.43, steel, 'matte', 0, -0.196)
    for (let j = -3; j <= 3; j++)
      k.drum(-1.51 + j * 0.078, 1.251, -d + 2.041, 0.041, 0.046, 0.041, black)
    k.solid(-1.9, -d + 2.029, 2.493, 0.922)
  }
  if (baxter || code === '046') {
    const x = baxter ? -4.83 : 2.79,
      z = -d + 1.62
    box(x, 0.49, z, 1.39, 0.98, 0.68, oak, 'wood')
    box(x, 1.03, z, 1.54, 0.101, 0.875, '#524134')
    box(x + 0.18, 1.26, z, 0.546, 0.37, 0.106, black, 'matte', 0, 0.32)
    box(x - 0.48, 1.27, z, 0.021, 0.447, 0.021, black, 'metal', 0, -0.4)
    k.oval(x - 0.48, 1.48, z - 0.083, 0.064, 0.074, 0.104, black)
    k.solid(x, z, 1.54, 0.875)
  }
  return {
    rise,
    spawn:
      bbb || broad
        ? {
            x: bbb ? 1.75 : 0,
            z: -d + 0.86,
            yaw: bbb ? pi + 0.253 : pi + 0.172,
            pitch: bbb ? 0.115 : -0.08,
          }
        : { x: 0.08, z: d - 0.99, pitch: baxter ? -0.202 : -0.14 },
  }
}
