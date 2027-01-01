import * as T from 'three'
import { painted } from '../../interiors/roomKit'
import { browneOven } from './browneOven'

const steel = '#a4a29b',
  trim = '#c3bda9',
  iron = '#252326',
  chrome = '#dbded8'
const laminate = '#d7ad75',
  ivory = '#f3e9cc',
  tile = '#ebe8db',
  glass = '#c5e2e4'
const sides = [-1, 1],
  half = Math.PI / 2

// Checkered public front from the dining videos, one column per bay.
// Panels sit on the case body and stop at the underside of the granite.
function checkerFront(box, left, front, w, columns) {
  const strip = 0.05,
    tall = 0.227
  const wide = (w - 2 * strip) / columns
  for (const u of [left + strip / 2, left + w - strip / 2])
    box(u, 0.5005, front - 0.0215, strip, 3 * tall, 0.055, iron)
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < columns; j++) {
      const u = left + strip + (j + 0.5) * wide
      const y = 0.841 - (row + 0.5) * tall
      const tan = (row + j) % 2
      box(u, y, front - 0.0245, wide, tall, 0.049, tan ? laminate : ivory, tan ? 'wood' : 'matte')
    }
}

// Front-facing modular casework. The opening photo and the closer 2024
// view share the two-tone fronts, inset plates, controls and square posts.
// A checker replaces the doors on that many bays from the left.
function casework({ box, drum, solid }, x, z, w, d, stands = 0, checker = 0) {
  const front = z + d / 2
  solid(x, z, w + 0.082, d + 0.063)
  box(x, 0.083, z, w - 0.107, 0.161, d - 0.092, iron)
  box(x, 0.141, z, w - 0.06, 0.068, d - 0.067, steel, 'metal')
  box(x, 0.512, z - 0.022, w, 0.764, d - 0.054, laminate, 'wood')
  const panels = stands || Math.round(w / 0.8)
  const bay = w / panels
  if (checker) checkerFront(box, x - w / 2, front, checker * bay, checker)
  for (let i = checker; i < panels; i++) {
    const u = x + bay * (i - (panels - 1) / 2)
    for (const s of sides) {
      const a = u + s * 0.346 * bay
      box(a, 0.491, front - 0.036, bay * 0.309, 0.712, 0.071, laminate, 'wood')
      box(a, i % 2 ? 0.284 : 0.586, front + 0.007, bay * 0.304, 0.246, 0.033, ivory)
    }
    if (!stands) {
      box(u, 0.506, front - 0.014, bay * 0.397, 0.717, 0.056, i % 2 ? ivory : laminate, 'wood')
      continue
    }
    const width = bay * 0.416
    // Inset shelf, side cheeks, plate stack and dark heated well.
    box(u, 0.65, front - 0.043, width, 0.371, 0.034, '#393733', 'metal')
    for (const h of [0.517, 0.836]) box(u, h, front + 0.056, width, 0.027, 0.248, steel, 'metal')
    for (const side of sides)
      box(u + side * width * 0.5, 0.68, front + 0.042, 0.016, 0.331, 0.25, iron)
    box(u, 0.318, front - 0.015, width, 0.379, 0.053, i === panels - 1 ? ivory : laminate, 'wood')
    box(u, 0.402, front + 0.017, width * 0.831, 0.159, 0.019, '#403834', 'metal')
    for (const j of [-1, 0, 1]) {
      const a = u + j * 0.175
      box(a, 0.398, front + 0.038, 0.093, 0.092, 0.046, iron)
      box(
        a,
        0.394,
        front + 0.064,
        0.031,
        0.049,
        0.009,
        i === 1 ? '#ef4626' : '#662f23',
        i === 1 ? 'light' : 'matte',
      )
      drum(a, 0.468, front + 0.041, 0.017, 0.033, 0.017, '#ffb952', 'light', 0, half)
    }
    for (let j = 0; j < 2; j++) {
      const a = u + (j - 0.5) * 0.317
      const count = 1 + ((2 * i + j * 5) % 9)
      for (let k = 0; k < count; k++) {
        const y = 0.534 + 0.011 * k
        const color = k % 2 ? '#ad8a52' : '#dfbe7b'
        drum(a, y, front + 0.05, 0.26, 0.012, 0.229, color)
      }
    }
  }
  box(x, 0.899, z, w + 0.101, 0.116, d + 0.133, '#ffffff', 'granite')
  box(x, 0.951, z, w + 0.11, 0.027, d + 0.142, '#fffbef', 'granite')
}

function pan({ box, rounded, oval, drum, random }, x, z, i) {
  rounded(x, 0.981, z, 0.418, 0.052, 0.61, chrome, 'metal')
  rounded(x, 1.012, z, 0.381, 0.033, 0.571, '#695749', 'metal')
  if (i % 3 === 0) {
    // Stamped lids with a small rolled lip and a raised handle.
    rounded(x, 1.048, z, 0.388, 0.063, 0.56, '#b1b2aa', 'metal')
    for (const s of sides) box(x + s * 0.052, 1.094, z, 0.013, 0.049, 0.026, iron)
    box(x, 1.122, z, 0.126, 0.018, 0.024, steel, 'metal')
  } else {
    const swatches = [
      ['#9c4a2a', '#d07334', '#cc9d50'],
      ['#e7c15b', '#f3d9a1', '#dbb869'],
      ['#8e9c43', '#567738', '#e68743'],
    ]
    const colors = swatches[(i + Math.floor(i / 3)) % 3]
    rounded(x, 1.021, z, 0.365, 0.022, 0.549, colors[0])
    for (let j = 0; j < 38; j++) {
      const a = x + random() * 0.286 - 0.143,
        b = z + random() * 0.465 - 0.236
      oval(
        a,
        1.028 + random() * 0.02,
        b,
        0.052 + random() * 0.037,
        0.03 + random() * 0.03,
        0.098,
        colors[j % 3],
        'matte',
        random() * 3,
      )
    }
    const s = i % 2 ? -1 : 1
    oval(x, 1.069, z + 0.116, 0.076, 0.034, 0.117, chrome, 'metal')
    box(x + 0.047 * s, 1.124, z + 0.247, 0.026, 0.019, 0.317, steel, 'metal', 0.272 * s, -0.39)
  }
}

function shields({ box, drum }, x, z, w, count) {
  const bay = w / count
  for (let j = 0; j <= count; j++) {
    const u = x - w / 2 + j * bay
    for (const s of sides) {
      box(u, 0.473, z + s * 0.675, 0.099, 0.941, 0.092, '#342f2c')
      box(u, 0.048, z + s * 0.675, 0.151, 0.073, 0.122, iron)
      box(u, 1.19, z + s * 0.454, 0.027, 0.514, 0.031, steel, 'metal')
      box(u, 1.536, z + s * 0.404, 0.032, 0.033, 0.302, chrome, 'metal', 0, s * 1.155)
      drum(u, 1.652, z + s * 0.339, 0.043, 0.054, 0.043, steel, 'metal', 0, half)
    }
    box(u, 1.663, z, 0.043, 0.058, 0.699, steel, 'metal')
  }
  box(x, 1.674, z, w, 0.027, 0.692, glass, 'glass')
  // Green cut edges under the continuous serving shelf.
  for (const s of sides)
    box(x + s * w / 2, 1.674, z, 0.009, 0.027, 0.692, '#57867c', 'metal')
  for (const s of sides) {
    box(x, 1.534, z + s * 0.401, w, 0.286, 0.014, glass, 'glass', 0, -s * 0.415)
    box(x, 1.407, z + s * 0.461, w, 0.012, 0.013, '#407974', 'metal')
    box(x, 1.661, z + s * 0.343, w, 0.028, 0.033, chrome, 'metal')
    box(x, 1.634, z + s * 0.259, w, 0.041, 0.109, laminate, 'wood')
    box(x, 1.607, z + s * 0.259, w - 0.069, 0.014, 0.046, '#fff8cf', 'light')
  }
}

function hotIsland(kit) {
  const { box, drum, oval } = kit
  const x = -0.59,
    z = -12.551,
    w = 5.448
  casework(kit, x, z, w, 1.25, 3)
  shields(kit, x, z, w, 3)
  for (let f = 0; f < 8; f++) pan(kit, -3.066 + 0.442 * f, z, f)
  for (const a of [1.024, 1.574])
    for (const b of [-0.262, 0.262]) {
      drum(a, 0.984, z + b, 0.449, 0.052, 0.452, chrome, 'metal')
      drum(a, 1.015, z + b, 0.384, 0.021, 0.384, '#776153', 'metal')
      drum(a, 1.034, z + b, 0.351, 0.044, 0.351, '#c0924e')
      box(a + 0.038, 1.073, z + b + 0.165, 0.027, 0.019, 0.292, steel, 'metal', 0.21, -0.29)
    }
  // Sample plates above the glass and paper tags on the shelf. Dishes
  // rotate. Avoid assigning a permanent menu to a particular steam pan.
  for (const [i, u] of [-2.094, -1.2, -0.347, 0.49].entries()) {
    drum(u, 1.692, z, 0.219, 0.01, 0.219, '#a99981')
    drum(u, 1.716, z, 0.362, 0.042, 0.366, '#e9dfcc')
    drum(u, 1.737, z, 0.316, 0.008, 0.318, '#fff4dc')
    for (let j = -1; j <= 1; j++)
      oval(
        u + j * 0.083,
        1.769,
        z,
        0.123,
        0.065,
        0.174,
        ['#a24b28', '#8c9945', '#e3b85d', '#c77b4e'][(j + i + 2) % 4],
      )
    box(u, 1.701, z - 0.164, 0.228, 0.024, 0.071, steel, 'metal')
    box(u, 1.873, z - 0.191, 0.221, 0.367, 0.019, '#faf5ec', 'matte', 0, -0.144)
    for (let j = 0; j < 4; j++) {
      const y = 1.972 - j * 0.043
      box(u, y, z - 0.165 - 0.006 * j, 0.128 + 0.009 * j, 0.008, 0.008, j ? '#ac9890' : '#a44429')
    }
    box(u, 1.634, z + 0.363, 0.153, 0.059, 0.013, '#e3dbcd', 'matte', 0, -0.46)
  }
  // Vertical support visible above the service guard.
  drum(0.614, 3.054, z - 0.529, 0.049, 4.192, 0.049, steel, 'metal')
}

function display({ box, panel }, x, y, z, heading, lines) {
  box(x, y, z, 1.41, 0.87, 0.073, iron)
  const map = painted(768, 456, (g, w, h) => {
    g.fillStyle = '#08112a'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#c44a26'
    g.fillRect(0, 18, w, 68)
    // Reproduce the hanging screens' linked hexagons and warm header
    // with original lettering. No menu photo, price or calendar date.
    g.strokeStyle = '#658abb'
    g.lineWidth = 4
    g.beginPath()
    for (let y = 172; y < h + 80; y += 142) {
      for (let i = 0; i <= 6; i++) {
        const a = i * Math.PI / 3
        const u = 44 + 82 * Math.cos(a)
        const v = y + 82 * Math.sin(a)
        if (i === 0) g.moveTo(u, v)
        else g.lineTo(u, v)
      }
    }
    g.stroke()
    g.fillStyle = '#fbf4eb'
    g.font = 'bold 52px sans-serif'
    g.fillText(heading, 23, 69, w - 48)
    g.font = '44px sans-serif'
    for (const [i, line] of lines.entries()) g.fillText(line, 160, 177 + 70 * i, w - 184)
    g.fillStyle = '#9cbbe6'
    g.font = 'bold 28px sans-serif'
    g.fillText('Caltech Dining', 160, 421)
  })
  panel(x, y, z + 0.038, 1.356, 0.799, map)
}

// Round griddle beneath the right extractor, from the 2025 service clip.
// The kitchen's access block already covers its footprint.
function griddle({ box, drum, oval }) {
  const x = 1.58,
    z = -19.45
  box(x, 0.006, z, 1, 0.012, 1, '#9f2b25')
  drum(x, 0.343, z, 0.76, 0.686, 0.76, iron)
  drum(x, 0.71, z, 1.42, 0.048, 1.42, '#55575a', 'metal')
  drum(x, 0.81, z, 0.8, 0.152, 0.8, '#45464a', 'metal')
  drum(x, 0.913, z, 1.1, 0.054, 1.1, '#1d1c1e', 'metal')
  // Narrow lip around the catch tray. Rim and seam sizes are estimates.
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6
    const a = x + 0.675 * Math.sin(t),
      b = z + 0.675 * Math.cos(t)
    box(a, 0.743, b, 0.362, 0.018, 0.016, '#63666a', 'metal', t)
  }
  for (const t of [-0.7, 0, 0.7]) {
    const a = x + 0.4 * Math.sin(t),
      b = z + 0.4 * Math.cos(t)
    box(a, 0.81, b, 0.008, 0.14, 0.006, '#2e2f32', 'metal', t)
  }
  // Small mounds of shredded cabbage and noodles, placed by eye.
  for (const [u, v, color, accent, turn] of [
    [-0.23, -0.04, '#d9d8ac', '#678142', 0.5],
    [0.19, -0.16, '#d8b978', '#d8752f', -0.7],
    [0.08, 0.22, '#d5d2a0', '#678142', 1.9],
  ]) {
    oval(x + u, 0.972, z + v, 0.2, 0.068, 0.17, color, 'matte', turn)
    box(x + u, 1.006, z + v, 0.115, 0.008, 0.014, '#e8d49b', 'matte', turn + 0.6)
    box(x + u + 0.035, 1.003, z + v + 0.028, 0.027, 0.012, 0.013, accent, 'matte', turn)
  }
}

// Closed roll shutter behind the plate case. The case runs back through
// this plane, so the curtain starts at its worktop. Rib pitch is an estimate.
function shutter({ box }) {
  const x = -8.21,
    w = 1.94,
    foot = 0.965,
    pitch = 0.105,
    ribs = 13
  const h = ribs * pitch
  box(x, foot + h / 2, -17.422, w, h, 0.014, '#7e7f7d', 'metal')
  for (let i = 0; i < ribs; i++)
    box(x, foot + (i + 0.5) * pitch, -17.409, w, 0.062, 0.012, '#9b9c99', 'metal')
}

// Pendants midway between the Browne screen and the left extractor.
// Their drop keeps the shades visible below the screen from the aisle.
function pendants({ box, cone }) {
  const z = -18.12,
    ceiling = 5.12,
    top = 2.55
  for (const x of [-6.17, -5.47]) {
    box(x, (ceiling + top) / 2, z, 0.012, ceiling - top, 0.012, iron)
    cone(x, top - 0.095, z, 0.14, 0.19, 0.14, '#7d5a26')
    box(x, top - 0.196, z, 0.055, 0.012, 0.055, '#ffe2a6', 'light')
  }
}

function kitchen(kit) {
  const { box, drum, solid } = kit
  // Stainless hood banks, hanging monitors and the rear counter return.
  // Stop access on the public side. The kitchen beyond is a shallow backdrop.
  solid(-1.394, -19.299, 11.357, 6.15, false)
  solid(6.728, -21.766, 5.009, 1.696, false)
  // Continue the public side aisle to the adjacent closed door.
  box(-7.112, 1.802, -19.409, 0.125, 3.604, 4.858, '#c8bdab')
  casework(kit, -8.171, -16.976, 1.93, 1.132)
  solid(-8.188, -19.47, 2.198, 5.728, false)
  box(-8.227, 2.003, -17.488, 2.201, 4.19, 0.118, ivory)
  shutter(kit)
  for (let j = 0; j < 4; j++) {
    const x = -8.843 + j * 0.444
    for (let k = 0; k < 12; k++) drum(x, 0.976 + 0.019 * k, -16.904, 0.319, 0.018, 0.319, '#f3e4c2')
  }
  box(4.282, 1.754, -19.487, 0.152, 3.521, 4.782, '#d7b892')
  box(6.708, 2.128, -21.269, 5.139, 4.408, 0.171, '#e1bb87')
  box(0, 1.841, -22.215, 18.61, 3.681, 0.125, tile)
  for (let j = -18; j <= 18; j++) box(j * 0.501, 1.661, -22.141, 0.012, 3.324, 0.019, '#cfcab8')
  for (let j = 0; j < 12; j++) box(0, 0.128 + j * 0.252, -22.14, 18.37, 0.014, 0.019, '#ccc6b9')
  for (const side of sides) {
    // Both banks end inside the 11.3 m run between the side walls.
    const x = -1.379 + side * 2.808
    // The hearth takes two bays beside the station menu. Shorten the
    // range and its worktop there, leaving the overhead extraction intact.
    const bay = 1.052
    const firstRange = side > 0 ? 2 : 0
    const gap = firstRange * bay
    const center = x + gap / 2
    const width = 5.524 - gap
    if (gap) browneOven(kit.fixture(x - width / 2, -20.2, 0))
    box(center, 0.55, -21.275, width, 1.105, 1.365, steel, 'metal')
    box(center, 1.144, -21.24, 5.571 - gap, 0.115, 1.778, chrome, 'metal')
    box(center, 1.667, -22.068, 5.513 - gap, 1.241, 0.125, '#838583', 'metal')
    box(x, 3.861, -20.198, 5.202, 2.288, 2.98, '#b2afa4', 'metal')
    box(x, 2.64, -20.198, 5.32, 0.657, 3.19, '#bcbab3', 'metal')
    box(x, 2.302, -18.942, 5.167, 0.033, 0.468, '#faf3df', 'light')
    for (let j = -3; j <= 3; j++) {
      box(x + j * 0.731, 2.338, -18.606, 0.657, 0.023, 0.04, '#fff6e1', 'light')
    }
    for (const h of [2.35, 2.927]) {
      box(x, h, -18.547, 5.448, 0.057, 0.099, chrome, 'metal')
      for (const s of sides) box(x + s * 2.694, h, -20.064, 0.066, 0.062, 3.132, chrome, 'metal')
    }
    for (let k = -4; k <= 4; k++) {
      box(x + k * 0.598, 2.613, -18.55, 0.035, 0.671, 0.043, trim, 'metal')
      box(x + k * 0.598, 3.586, -18.692, 0.028, 1.225, 0.039, steel, 'metal')
    }
    for (let j = firstRange; j < 5; j++) {
      const a = x + (j - 2) * bay
      box(a, 1.241, -21.187, 0.893, 0.37, 1.132, '#727471', 'metal')
      box(a, 1.3, -20.487, 0.948, 0.126, 0.253, iron)
      for (let i = 0; i < 4; i++)
        drum(
          a - 0.335 + i * 0.194,
          1.311,
          -20.348,
          0.067,
          0.054,
          0.067,
          '#3c3835',
          'metal',
          0,
          half,
        )
      box(a, 2.301, -19.931, 0.949, 0.031, 0.156, '#fff9df', 'light')
    }
  }
  griddle(kit)
  pendants(kit)
  casework(kit, -1.419, -16.971, 11.324, 1.088, 0, 4)
  for (const x of [-4.83, -1.71, 0.89, 2.903]) {
    box(x, 1.118, -16.953, 1.52, 0.282, 0.796, steel, 'metal')
    box(x, 1.268, -16.953, 1.521, 0.056, 0.807, iron)
    for (const d of sides) box(x + d * 0.651, 1.394, -16.87, 0.044, 0.859, 0.041, steel, 'metal')
    box(x, 1.876, -16.87, 1.456, 0.091, 0.577, steel, 'metal')
    box(x, 1.516, -16.609, 1.333, 0.53, 0.018, glass, 'glass', 0, -0.11)
  }
  box(6.58, 2.136, -21.178, 3.42, 4.371, 0.164, '#eac58d')
  box(6.083, 1.135, -21.035, 1.147, 2.268, 0.209, '#886a50')
  box(6.083, 1.134, -20.928, 1.061, 2.211, 0.053, '#d7b387')
  box(6.446, 1.008, -20.876, 0.179, 0.054, 0.046, steel, 'metal')
  for (const [x, turn] of [
    [-7.816, 0.58],
    [-5.822, 0.128],
    [1.105, -0.081],
    [3.88, -1.05],
  ]) {
    drum(x, 3.833, -17.614, 0.047, 2.283, 0.047, iron)
    display(
      kit.fixture(x, -17.614, turn),
      0,
      2.821,
      0,
      x < -7 ? 'Grill' : x < 0 ? 'Browne' : x > 3 ? 'Deli' : 'Rotating specials',
      x < -7
        ? ['Daily special']
        : x < 0
          ? ['Breakfast', 'Lunch', 'Dinner']
          : x > 3
            ? ['Sandwiches']
            : ['Plant based station', 'Mongolian BBQ'],
    )
  }
}

// Original display graphics. The serving-line photo resolves the blue
// fountain display and the red lettering on the mat, but no individual
// flavors or prices can be read.
function fountainFace() {
  return painted(256, 256, (g, w, h) => {
    g.fillStyle = '#20272c'
    g.fillRect(0, 0, w, h)
    g.translate(w / 2, h / 2)
    const disc = (x, y, r, c) => {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fillStyle = c
      g.fill()
    }
    disc(0, 0, 123, '#6597bb')
    disc(0, 0, 115, '#143654')
    disc(0, 0, 106, '#d7edf2')
    const buttons = ['#b11e1f', '#087a55', '#e0931e', '#2981a2', '#8b392d']
    for (let j = -2; j <= 2; j++) {
      const span = 4 - Math.abs(j)
      for (let i = 0; i <= span; i++)
        disc((i - span / 2) * 36, j * 34, 14, buttons[(i + j + 3) % buttons.length])
    }
  })
}

function beverage(kit) {
  const { box, rounded, solid, drum, panel } = kit
  // The red fountain and coffee dispenser stand to the right when looking
  // across the self-serve line. The metal bulkhead continues above them.
  const x = 5.878,
    z = -14.204
  solid(x - 0.116, z, 1.728, 2.375)
  box(x, 0.046, z, 1.274, 0.095, 2.301, iron)
  rounded(x, 1.095, z, 1.242, 2.047, 2.268, '#b61e19')
  rounded(x - 0.132, 1.104, z + 0.089, 1.228, 2.054, 1.098, '#e32622')
  box(x - 0.768, 1.422, z + 0.086, 0.074, 0.828, 0.854, '#20272c')
  panel(x - 0.808, 1.461, z + 0.086, 0.666, 0.666, fountainFace(), -half)
  box(x - 0.729, 0.884, z + 0.084, 0.217, 0.449, 0.571, iron)
  box(x - 0.847, 0.64, z + 0.084, 0.181, 0.033, 0.651, steel, 'metal')
  const mat = painted(384, 192, (g, w, h) => {
    g.fillStyle = '#292627'
    g.fillRect(0, 0, w, h)
    for (let j = 6; j < h - 6; j += 4) {
      g.fillStyle = '#443c391f'
      g.fillRect(6, j, w - 12, 2)
    }
    g.font = 'italic bold 58px Georgia'
    g.fillStyle = '#c34e41'
    g.textAlign = 'center'
    g.fillText('freestyle', w / 2, 122)
  })
  box(x - 1.324, 0.006, z, 1.07, 0.012, 2.019, '#201c1c')
  panel(x - 1.324, 0.014, z, 1.983, 1.035, mat, -half, -half)
  const label = painted(272, 602, (g, w, h) => {
    g.fillStyle = '#b72021'
    g.fillRect(0, 0, w, h)
    g.translate(78, 497)
    g.rotate(-half)
    g.fillStyle = '#fff5e8'
    g.font = 'italic bold 85px Georgia'
    g.fillText('Coca-Cola', 0, 68)
  })
  panel(x, 1.235, z + 1.141, 0.872, 1.57, label)
  for (const dx of [-0.47, -0.36, 0.43])
    box(x + dx, 1.77, z + 1.142, 0.019, 0.428, 0.006, '#e96059', 'light')
  box(5.979, 3.609, -14.439, 1.483, 3.076, 2.694, '#c3bfb5', 'metal')
  for (const h of [2.138, 3.274]) box(5.979, h, -14.439, 1.496, 0.026, 2.709, steel, 'metal')
  for (const d of [-1, 0, 1]) {
    const v = -14.439 + d * 0.755
    drum(4.905, 3.789, v, 0.018, 2.068, 0.018, iron)
    drum(4.905, 2.62, v, 0.138, 0.475, 0.138, '#fff9ec', 'light')
    box(5.228, 2.62, v + 0.012, 0.021, 0.561, 0.117, '#ede4d1', 'metal')
  }
  // Vented coffee cabinet and cup stacks.
  solid(5.843, -11.607, 2.438, 2.523)
  box(5.848, 0.508, -11.616, 2.106, 0.918, 2.21, laminate, 'wood')
  for (let j = 0; j < 24; j++) box(4.788, 0.182 + 0.03 * j, -11.616, 0.024, 0.012, 2.056, '#774f34')
  box(5.822, 0.947, -11.616, 2.27, 0.09, 2.312, '#ffffff', 'granite')
  rounded(5.348, 1.522, -12.144, 1.18, 1.019, 1.01, '#28272a')
  box(4.762, 1.628, -12.144, 0.067, 0.481, 0.821, '#1c2428')
  box(4.726, 1.657, -12.144, 0.043, 0.188, 0.393, '#537587', 'light')
  for (let i = 0; i < 4; i++) {
    const v = -12.274 + i * 0.088
    box(4.701, 1.667, v, 0.009, 0.101, 0.064, '#d9e7e6', 'light')
    box(4.697, 1.672, v, 0.009, 0.043, 0.051, i < 2 ? '#967148' : '#543930')
  }
  for (let i = 0; i < 10; i++) box(5.453, 1.159 + i * 0.018, -11.637, 0.593, 0.008, 0.01, '#151619')
  box(5.014, 1.877, -11.636, 0.304, 0.059, 0.018, '#a8a292', 'metal')
  // Tall clear stack of lids at the end of the line.
  drum(4.943, 1.174, -11.049, 0.145, 0.368, 0.145, '#363637')
  for (let j = 0; j < 6; j++)
    drum(4.943, 1.353 + j * 0.013, -11.049, 0.123, 0.012, 0.123, '#c6c5bc', 'metal')
  for (const d of sides) {
    drum(4.711, 1.364, -12.144 + d * 0.227, 0.078, 0.181, 0.078, chrome, 'metal')
    box(4.701, 1.052, -12.144 + d * 0.227, 0.264, 0.051, 0.332, steel, 'metal')
    for (let i = 0; i < 5; i++) {
      const h = 1.062 + 0.068 * i
      drum(4.881, h, -11.414 + d * 0.082, 0.113, 0.142, 0.113, '#eae2d4')
      drum(4.881, h + 0.067, -11.414 + d * 0.082, 0.127, 0.018, 0.127, '#c6b69e')
    }
  }
}

// Aisle-side accessories visible in the checkout and beverage views.
function counterCaddy({ box, drum }, x, z) {
  box(x, 1.066, z, 0.418, 0.181, 0.198, '#453630')
  for (let i = 0; i < 3; i++) {
    const u = x - 0.133 + 0.133 * i
    box(u, 1.149, z, 0.116, 0.028, 0.174, '#251d1b')
    for (let j = 0; j < 7; j++) {
      const v = z - 0.053 + j * 0.016
      box(
        u + 0.007 * Math.sin(j * 4),
        1.189 + (j % 3) * 0.007,
        v,
        0.093,
        0.112,
        0.015,
        ['#e5dac6', '#c49b73', '#e9d8aa'][i],
        'matte',
        0,
        j * 0.042 - 0.122,
      )
    }
  }
  drum(x + 0.299, 1.061, z, 0.123, 0.19, 0.123, steel, 'metal')
  for (let j = 0; j < 14; j++) {
    const t = 2.4 * j
    drum(
      x + 0.299 + 0.041 * Math.cos(t),
      1.186,
      z + 0.039 * Math.sin(t),
      0.009,
      0.224 + (j % 6) * 0.008,
      0.009,
      '#dcc592',
      'matte',
      0,
      Math.sin(t) * 0.127,
      Math.cos(t) * 0.087,
    )
  }
}

function planter({ drum, oval, box }, x, y, z) {
  drum(x, y + 0.096, z, 0.274, 0.192, 0.274, '#6f4934')
  drum(x, y + 0.181, z, 0.316, 0.046, 0.316, '#965636')
  drum(x, y + 0.21, z, 0.277, 0.014, 0.277, '#453328')
  for (let i = 0; i < 16; i++) {
    const t = i * 2.4,
      r = 0.078 + (i % 4) * 0.027,
      h = 0.267 + ((i * 7) % 9) * 0.034
    const a = x + r * Math.sin(t),
      b = z + r * Math.cos(t)
    box(a, y + 0.228 + h * 0.28, b, 0.012, h * 0.659, 0.011, '#5b6535')
    oval(
      a,
      y + 0.232 + h * 0.661,
      b,
      0.127,
      h,
      0.048,
      ['#677738', '#798843', '#4a662d', '#8d9545'][i % 4],
      'matte',
      t,
      0.388 + (i % 6) * 0.147,
    )
  }
}

function chilledCase(kit) {
  const { box, rounded } = kit
  // Curved glass, folded rear lip, three illuminated trays.
  casework(kit, 0, 0, 3.073, 1.143)
  box(0, 1.243, -0.478, 3.061, 0.669, 0.108, '#353239')
  for (let j = 0; j <= 8; j++) {
    const t = ((j + 0.5) * half) / 9,
      h = 0.947 + 0.665 * Math.sin(t),
      v = -0.166 + 0.699 * Math.cos(t)
    box(0, h, v, 3.083, 0.126, 0.018, glass, 'glass', 0, -t)
    for (const u of [-1, 0, 1]) box(u * 1.509, h, v, 0.037, 0.128, 0.052, steel, 'metal', 0, -t)
  }
  for (let i = 0; i < 3; i++) {
    const h = 0.981 + i * 0.216
    box(0, h, 0, 3.029, 0.025, 0.679, chrome, 'metal')
    for (let j = 0; j < 8; j++) {
      const u = -1.31 + j * 0.374
      rounded(
        u,
        h + 0.084,
        -0.004,
        0.307,
        0.143,
        0.211,
        i === 0 ? '#a65c30' : i === 1 ? '#d3a652' : '#789353',
      )
      box(u, h + 0.153, -0.004, 0.068, 0.014, 0.224, '#fff4df')
    }
    box(0, h + 0.023, 0.347, 3.046, 0.031, 0.017, '#ffe5ab', 'light')
  }
  box(0, 1.61, -0.328, 3.132, 0.066, 0.425, chrome, 'metal')
  planter(kit, 0.926, 1.643, -0.32)
  planter(kit, -0.488, 1.643, -0.32)
}

function registers(kit) {
  const { box, drum, rounded, solid } = kit
  // A pair of registers along one counter, across from the refrigerated
  // display. The photograph looks over a low shelf at the queue entrance.
  casework(kit, 1.847, -4.268, 1.375, 3.838)
  const screen = painted(256, 172, (g, w, h) => {
    g.fillStyle = '#303d49'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ece7d7'
    g.fillRect(10, 14, 90, 146)
    for (let row = 0; row < 6; row++) {
      g.fillStyle = '#b6aea1'
      g.fillRect(19, 27 + row * 11, 58 + (row % 2) * 12, 4)
      for (let j = 0; j < 4; j++) {
        g.fillStyle = ['#9ab5bf', '#6e94a2', '#6a858a', '#d38b44'][(row + j) % 4]
        g.fillRect(111 + 34 * j, 16 + 24 * row, 29, 19)
      }
    }
  })
  for (const [x, z] of [
    [2.011, -3.043],
    [1.55, -5.227],
  ]) {
    box(x, 1.013, z, 0.721, 0.109, 0.448, iron)
    box(x, 1.204, z - 0.224, 0.099, 0.489, 0.083, steel, 'metal')
    rounded(x, 1.358, z - 0.143, 0.567, 0.403, 0.077, '#353238')
    kit.panel(x, 1.36, z - 0.097, 0.503, 0.333, screen)
    box(x, 1.057, z + 0.125, 0.517, 0.061, 0.257, '#332f2e', 'matte', 0, 0.138)
    for (let i = 0; i < 5; i++)
      box(
        x,
        1.101 - i * 0.007,
        z + 0.044 + i * 0.043,
        0.482,
        0.009,
        0.023,
        '#a39b8f',
        'matte',
        0,
        0.138,
      )
    box(x - 0.363, 1.096, z + 0.326, 0.138, 0.212, 0.143, iron)
    box(x - 0.363, 1.219, z + 0.341, 0.174, 0.071, 0.273, '#2b3237', 'matte', 0, 0.554)
    box(x - 0.363, 1.253, z + 0.36, 0.137, 0.021, 0.168, '#67a1ae', 'light', 0, 0.554)
  }
  const rail = (x, w) => {
    const v = -1.36
    const span = w - 0.22
    for (const a of [x - span / 2, x, x + span / 2]) {
      drum(a, 0.503, v, 0.046, 1.001, 0.046, steel, 'metal')
      drum(a, 0.0255, v, 0.206, 0.051, 0.206, iron, 'metal')
      drum(a, 0.949, v, 0.067, 0.103, 0.067, iron)
    }
    solid(x, v, w, 0.226)
    box(x, 0.946, v, span, 0.062, 0.018, '#201e23')
  }
  rail(3.208, 5.47)
  rail(-3.985, 5.34)
  counterCaddy(kit, 1.905, -3.982)
  counterCaddy(kit, 5.713, -11.216)
  chilledCase(kit.fixture(-2.655, -4.239, 0.493))
  const rack = kit.fixture(-5.672, -3.561, 0.173)
  casework(rack, 0, 0, 1.394, 0.869)
  counterCaddy(rack, 0, 0.117)
  for (const u of [-0.548, -0.403, 0.493])
    for (let j = 0; j < 14; j++) {
      const h = 1.023 + j * 0.023
      rack.drum(u, h, -0.089, 0.132, 0.125, 0.132, ivory)
      rack.drum(u, h + 0.063, -0.089, 0.149, 0.012, 0.149, '#e9d5ad')
    }
  casework(kit, 4.878, -4.185, 3.94, 1.134)
  shields(kit, 4.878, -4.185, 3.89, 2)
  for (let j = 0; j < 8; j++) pan(kit, 3.289 + j * 0.449, -4.185, j + 1)
  box(4.665, 2.91, -4.091, 1.484, 0.396, 0.06, '#ece4d2')
  const sign = painted(480, 128, (g, w, h) => {
    g.fillStyle = '#f0e5d6'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#efad36'
    g.fillRect(21, 21, 95, 86)
    g.fillStyle = '#39372e'
    g.font = 'bold 56px sans-serif'
    g.fillText('Deli', 144, 85)
  })
  kit.panel(4.665, 2.91, -4.056, 1.461, 0.382, sign)
  for (const side of sides) drum(4.665 + side * 0.592, 3.31, -4.09, 0.017, 0.448, 0.017, steel)

  drum(-5.207, 3.105, -4.091, 0.044, 0.206, 0.044, iron, 'metal')
  box(-5.207, 2.62, -4.091, 1.486, 0.866, 0.076, iron)
  kit.panel(-5.207, 2.62, -4.048, 1.42, 0.806, diningMonitor('Grab & Go'))
  box(9.032, 2.811, 1.326, 0.12, 0.846, 1.484, iron)
  kit.panel(8.965, 2.811, 1.326, 1.427, 0.791, diningMonitor('Browne Dining'), -half)
}

// Illustrative station cards, with no time-sensitive menu or prices.
function diningMonitor(title) {
  return painted(480, 270, (g, w, h) => {
    g.fillStyle = '#175788'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#bfe6f5'
    g.fillRect(5, 5, 349, 183)
    g.fillStyle = '#ce3841'
    g.fillRect(5, 189, 349, 49)
    g.fillStyle = '#fff8eb'
    g.font = 'bold 34px sans-serif'
    g.fillText(title, 21, 225)
    g.font = 'bold 20px sans-serif'
    g.fillText('Caltech', 373, 49)
    g.fillText('Dining', 373, 74)
    for (let i = 0; i < 3; i++) {
      const x = 18 + i * 111
      g.fillRect(x, 22, 100, 146)
      g.fillStyle = ['#ecc573', '#69ad85', '#ee9964'][i]
      g.fillRect(x, 22, 100, 27)
      g.fillStyle = '#7797ac'
      for (let j = 0; j < 6; j++) g.fillRect(x + 7, 63 + j * 17, 83 - ((i + j) % 3) * 10, 4)
      g.fillStyle = '#fff8eb'
    }
    g.fillRect(6, 244, 468, 20)
  })
}

function canopies({ assembly, box, drum }) {
  // Rounded soffits photographed over the serving islands. Keep the gaps
  // open above the lights so the exposed framing remains visible.
  function canopy(x, z, w, d, r, base, h, finish) {
    const shape = new T.Shape()
    const a = w / 2,
      b = d / 2
    shape.moveTo(-a + r, -b)
    shape.lineTo(a - r, -b)
    shape.quadraticCurveTo(a, -b, a, -b + r)
    shape.lineTo(a, b - r)
    shape.quadraticCurveTo(a, b, a - r, b)
    shape.lineTo(-a + r, b)
    shape.quadraticCurveTo(-a, b, -a, b - r)
    shape.lineTo(-a, -b + r)
    shape.quadraticCurveTo(-a, -b, -a + r, -b)
    const geo = new T.ExtrudeGeometry(shape, { depth: h, curveSegments: 10, bevelEnabled: false })
    geo.rotateX(-half)
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color: finish }))
    mesh.position.set(x, base, z)
    assembly.add(mesh)
  }
  for (const [u, v, w, d] of [
    [-0.427, -16.765, 9.091, 4.675],
    [-4.867, -4.615, 6.059, 3.74],
    [4.916, -4.588, 6.158, 3.814],
  ]) {
    canopy(u, v, w, d, 1.54, 3.405, 0.371, ivory)
    if (u < -3) canopy(u, v, w - 0.32, d - 0.173, 1.502, 3.182, 0.226, '#94472d')
    canopy(u, v, w + 0.341, d + 0.341, 1.693, 3.771, 0.104, '#fff9e8')
    canopy(u, v, w + 0.438, d + 0.438, 1.74, 3.876, 0.381, '#decba3')
    for (const s of sides) {
      box(u + s * w * 0.284, 4.658, v, 0.147, 0.93, 0.163, '#918475')
      for (let j = 0; j < 3; j++) {
        const a = u - w * 0.338 + w * 0.338 * j
        drum(a, u < -3 ? 3.165 : 3.386, v + s * d * 0.265, 0.207, 0.04, 0.207, '#fffadd', 'light')
      }
    }
  }
  // The front arc and shadow gap create the stepped canopy visible behind
  // the pendant row. The frame above is open between the two coves.
  for (const [y, w, d, h, c] of [
    [3.386, 7.16, 2.857, 0.214, ivory],
    [3.59, 7.4, 2.96, 0.069, '#fff5d7'],
    [3.662, 7.79, 3.152, 0.366, '#f1debb'],
  ]) {
    drum(0.288, y, -14.826, w, h, d, c)
  }
  for (const x of [-2.011, 1.961, 3.076]) {
    drum(x, 3.27, -14.577, 0.129, 0.038, 0.129, '#fff9e1', 'light')
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.264,
      z = -11.271
    drum(x, 3.97, z, 0.013, 2.172, 0.013, trim, 'metal')
    drum(x, 2.847, z, 0.184, 0.466, 0.184, '#fff9ed', 'light')
    drum(x, 3.08, z, 0.167, 0.023, 0.167, steel, 'metal')
    drum(x, 2.611, z, 0.164, 0.014, 0.164, '#fff9e5', 'light')
  }
  for (const u of [-6.76, -2.057, 2.541, 7.23])
    for (const v of [-13.07, -8.31]) {
      box(u, 4.309, v, 2.803, 0.381, 1.528, '#e4d7b9')
      box(u, 4.107, v, 2.784, 0.079, 1.52, '#f1e5c7')
      box(u, 4.052, v, 1.998, 0.035, 0.693, '#fffceb', 'light')
    }
}

export function servery(kit) {
  kitchen(kit)
  hotIsland(kit)
  beverage(kit)
  registers(kit)
  canopies(kit)
  return [
    [-2.51, -18.42, 0.21],
    [0.93, -18.305, -0.267],
  ]
}
