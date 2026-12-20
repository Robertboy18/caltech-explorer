import { gardenWindow, cream, sides, steel } from './roomDetails'
import { painted } from './roomKit'

const pi = Math.PI,
  black = '#202027',
  oak = '#a1603d'

const fabrics = {
  '046': '#29282a',
  '072': '#37383a',
  '074': '#21709a',
  '076': '#bbb9b3',
  '077': '#654534',
  '096': '#803549',
}

// The aisles use the same grade as the rows. A row is split at the
// center to keep a navigable route even with a narrow phone viewport.
function rake(k, first, count, pitch, step, columns, color) {
  const { box, d, w } = k
  const back = k.code === '091' ? box : k.rounded
  const upholstery = fabrics[k.code] ?? '#8c2035'
  const rise = (z) => step * Math.max(0, Math.min(count, Math.floor((z - first) / pitch) + 1))
  for (let i = 0; i < count; i++) {
    const z = first + (i + 0.5) * pitch,
      y = rise(z)
    box(0, y / 2, z, w * 2, y, pitch + 0.001, color)
    for (const s of [-1, 1]) {
      const n = columns + (k.code === '074' ? Math.min(2, Math.floor(i / 3)) : 0)
      for (let j = 0; j < n; j++) {
        const x = s * (1.03 + j * 0.608)
        // BBB has long writing surfaces that wrap toward the lecturer.
        const arc = k.code === '076' ? x * x * 0.014 : 0
        if (k.code === '076') {
          const tilt = x * 0.028
          box(x, y + 0.501, z - arc - 0.369, 0.63, 0.517, 0.092, '#53291c', 'wood', tilt)
          box(x, y + 0.772, z - arc - 0.36, 0.628, 0.076, 0.424, cream, 'matte', tilt)
          if (j % 3 === 0) box(x, y + 0.153, z - arc - 0.36, 0.047, 0.3, 0.046, steel)
        }
        box(x, y + 0.258, z - arc, 0.107, 0.506, 0.28, black)
        box(x, y + 0.45, z - arc, 0.55, 0.134, 0.46, upholstery)
        back(x, y + 0.717, z - arc + 0.204, 0.566, 0.611, 0.104, upholstery, 'matte', 0, 0.109)
        box(x + s * 0.285, y + 0.52, z - arc, 0.05, 0.36, 0.45, black)
        box(x + s * 0.285, y + 0.71, z - arc, 0.059, 0.04, 0.456, oak)
        if (j === 0 || j === n - 1)
          k.seats.push({ x, z: z - arc, y: y + 1.2, yaw: Math.atan2(-x, z + d), pitch: -0.12 })
      }
      const width = n * 0.608
      if (k.code === '076') k.solid(s * (0.726 + width / 2), z - 0.36, width, 1.38, false)
      else k.solid(s * (0.726 + width / 2), z, width, 0.552, false)
      box(s * (w - 0.57), y + 0.012, z - pitch / 2 + 0.04, 1.1, 0.02, 0.038, '#efcd91', 'light')
    }
  }
  const rest = d - first - count * pitch
  box(0, (step * count) / 2, d - rest / 2, w * 2, step * count, rest, color)
  return rise
}

function blackboard(k, x, y, z, w, h) {
  const map = painted(512, 256, (c, W, H) => {
    c.fillStyle = '#43484d'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#e2e6e70a' : '#22222310'
      c.fillRect(k.random() * W, k.random() * H, 3 + k.random() * 68, 2 + k.random() * 7)
    }
  })
  k.box(x, y, z, w + 0.068, h + 0.063, 0.062, black)
  k.panel(x, y, z + 0.036, w, h, map)
  k.box(x, y - h / 2, z + 0.076, w, 0.029, 0.104, '#cdcbc0', 'metal')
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

export function lecture(k) {
  const { box, d, w, h } = k,
    noyes = k.code === '072'
  const rise = rake(k, -d + 3.63, 10, 0.961, noyes ? 0.284 : 0.197, noyes ? 8 : 9, '#817d78')
  box(0, 2.84, -d + 0.07, 2 * w, 5.68, 0.146, noyes ? '#cb8955' : '#925039', 'wood')
  if (noyes) {
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 3; j++) blackboard(k, i * 2.77, 1.52 + 1.62 * j, -d + 0.21, 2.64, 1.55)
    for (const s of [-1, 1]) {
      box(s * 5.32, 1.24, -d + 0.23, 1.37, 2.48, 0.163, black)
      box(s * 5.32, 3.89, -d + 0.6, 2.12, 2.78, 0.23, '#d7854e', 'wood', -0.23 * s)
      box(s * (w - 0.078), 2.17, 0, 0.154, 0.16, d * 2, oak, 'wood', 0, -0.204)
    }
    periodic(k)
    k.solid(0, -d + 1.66, 4.63, 0.97)
    k.rounded(0, 0.489, -d + 1.66, 4.6, 0.978, 0.858, '#c37545', 'wood')
    k.rounded(0, 1.014, -d + 1.66, 4.68, 0.092, 0.99, black)
  } else {
    box(0, 2.68, -d + 0.196, 6.43, 3.52, 0.13, '#181e24')
    for (const s of [-1, 1])
      for (let j = 0; j < 2; j++) blackboard(k, 5.07 * s, 1.82 + j * 1.74, -d + 0.18, 3.53, 1.68)
    for (let i = -7; i <= 7; i++) box(i, 5.06, -d + 0.156, 0.936, 0.93, 0.11, '#854229', 'wood')
    k.solid(-3.79, -d + 1.85, 0.84, 0.78)
    box(-3.79, 0.63, -d + 1.85, 0.84, 1.26, 0.78, '#713e2a', 'wood')
    for (let i = -6; i <= 6; i++) box(i * 1.29, h - 0.122, 0, 0.092, 0.25, 2 * d, '#f5efe9')
    for (let i = -5; i <= 5; i++) box(0, h - 0.122, i * 1.416, 2 * w, 0.26, 0.092, '#f5efe9')
    box(0, h - 0.59, 0, 0.47, 0.23, 0.47, white)
    box(0, h - 0.26, 0, 0.04, 0.45, 0.04, black)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++)
      k.drum(i * 2.64, h - 0.28, 4.2 * j, 0.21, 0.078, 0.21, '#fff1d8', 'light')
  return { rise, spawn: { x: 0, z: d - 1.08, pitch: noyes ? -0.144 : -0.097 } }
}
const white = '#ede4da'

export function weddingCake(k) {
  const { box, d, w } = k
  const rise = rake(k, -6.15, 18, 0.93, 0.091, 20, '#842a38')
  // Convex apron, red legs and a presentation screen. A reduced seat count
  // keeps the auditorium within the same rendering budget as other rooms.
  for (let i = -21; i <= 21; i++) {
    const x = i * 0.316,
      depth = 5.81 - 0.045 * x * x
    box(x, 0.42, -d + depth / 2, 0.32, 0.84, depth, '#413638')
    box(x, 0.846, -d + depth / 2, 0.32, 0.057, depth, black)
    k.solid(x, -d + depth / 2, 0.32, depth, false)
  }
  box(0, 4.05, -d + 0.1, 2 * w, 8.1, 0.24, '#282124')
  box(0, 4.28, -d + 0.71, 11, 6.17, 0.19, black)
  box(0, 4.28, -d + 0.84, 10.73, 5.9, 0.14, '#e3dbcc')
  for (const s of [-1, 1]) {
    for (let j = 0; j < 29; j++) {
      k.drum(s * (5.64 + j * 0.33), 4.29, -d + 1.4, 0.421, 8.58, 0.61, j % 3 ? '#8d1a2e' : '#65182b')
      if (j % 4 === 0)
        k.drum(s * (5.64 + j * 0.33), 8.72, -d + 2.053, 0.212, 0.466, 0.211, '#ffe1ab', 'light')
    }
  }
  box(-4.9, 1.43, -10.89, 0.87, 1.13, 0.63, oak, 'wood')
  box(-4.9, 2.02, -10.89, 0.97, 0.106, 0.692, walnut, 'wood')
  // Gilded canopy. Radial folds descend from the oculus and terminate
  // just above the curved balcony. Flat facets catch different light.
  for (let i = 0; i < 144; i++) {
    const a = (i * pi) / 72
    const f = k.fixture(0, 0, a)
    const y = 11.67 + 0.111 * Math.cos(24 * a)
    for (let j = 0; j < 6; j++) {
      const r = 1.25 + j * 2.5
      f.box(
        0,
        y + (7.5 - r) * 0.205,
        r,
        r * 0.048 + 0.13,
        0.134,
        2.61,
        ['#daba78', '#d5a052', '#ae7f42', '#875629', '#ad753b', '#e6ad57'][i % 6],
        'metal',
        0,
        0.202,
      )
    }
    f.box(0, 10.08, 14, 0.647, 0.196, 0.46, '#ffcf86', 'light')
  }
  k.drum(0, 13.22, 0, 1.57, 0.316, 1.57, '#fff4c4', 'light')
  for (let i = -24; i <= 24; i++) {
    const x = i * 0.594,
      front = 7.9 - 0.034 * x * x
    const depth = d - front
    box(x, 5.11, d - depth / 2, 0.602, 0.38, depth, white)
    box(x, 5.57, front, 0.607, 0.98, 0.236, white)
    box(x, 5.97, front - 0.13, 0.609, 0.097, 0.066, '#a27d41')
    for (let j = 0; j < 5; j++)
      box(x, 6.09 + 0.273 * j, front + 0.75 + 0.95 * j, 0.55, 0.69, 0.42, '#8b2335')
    if (i % 3 === 0) k.drum(x, 4.894, front + 0.68, 0.21, 0.06, 0.21, '#ffdfa4', 'light')
  }
  const pattern = painted(512, 256, (c) => {
    c.fillStyle = '#e3d5b7'
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#9b795d'
    for (let i = 0; i < 54; i++)
      for (let j = 0; j < 26; j++) c.fillRect(i * 10 + (j % 2) * 5, j * 10, 2, 2)
  })
  for (const s of [-1, 1]) {
    k.panel(s * (w - 0.03), 5, 0, d * 2, 10, pattern, (-s * pi) / 2).material.color.setScalar(0.7)
    box(s * (w - 0.09), 9.65, 0, 0.21, 0.213, 2 * d, '#ffe7b9', 'light')
  }
  return { rise, spawn: { x: 0, z: 5.3, pitch: 0.197 } }
}
const walnut = '#653725'

export function auditorium(k) {
  const { box, w, d, h, code } = k
  const bbb = code === '076',
    baxter = code === '077',
    broad = code === '096'
  const count = baxter ? 12 : bbb ? 9 : broad ? 9 : 8,
    step = baxter ? 0.234 : bbb ? 0.265 : broad ? 0.079 : 0.163
  const pitch = bbb ? 1.33 : 0.964,
    base = count * step
  const rise = rake(
    k,
    -d + 3.58,
    count,
    pitch,
    step,
    baxter ? 10 : bbb ? 9 : 7,
    broad ? '#864534' : '#868480',
  )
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
    if (baxter || code === '046')
      for (let j = 0; j < 2; j++)
        blackboard(k, s * w * 0.33, 1.48 + j * 1.19, -d + 0.15, w * 0.647, 1.129)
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
    // Von Kármán has a suspended projector and paired doors left of the boards.
    for (const s of sides) {
      box(-4.53 + s * 0.429, 1.086, -d + 0.111, 0.833, 2.172, 0.08, '#7d463b', 'wood')
      box(-4.53 + s * 0.094, 1.046, -d + 0.191, 0.038, 0.331, 0.095, steel, 'metal')
    }
    box(0, h - 0.218, -1.78, 0.047, 0.419, 0.047, steel)
    box(0, h - 0.523, -1.78, 0.568, 0.209, 0.447, cream)
    k.drum(0.152, h - 0.525, -2.004, 0.131, 0.074, 0.131, black, 'matte', 0, pi / 2)
    gardenWindow(k, w - 0.124, -1.27, -pi / 2, 6.924, 0.514, h - 0.35, 4, cream)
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
    box(-w + 0.143, 1.708, 1.247, 0.085, 2.97, 1.121, '#223347')
    box(-w + 0.201, 1.39, 1.247, 0.06, 0.062, 0.912, steel, 'metal')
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
