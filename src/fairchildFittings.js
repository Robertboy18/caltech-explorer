import {
  BufferGeometry,
  Float32BufferAttribute,
  MeshLambertMaterial,
  MeshPhongMaterial,
} from 'three'
import { uvFinish } from './finishMaps'
import { painted } from './roomKit'
import { bench, chair } from './roomFurniture'
import { pool } from './roomDetails'

const pi = Math.PI,
  sides = [-1, 1]
const oak = '#ae734d',
  cherry = '#8e512e',
  steel = '#9fbbb2',
  bronze = '#bb8261',
  ink = '#323535'

export function bookFinish() {
  // The broad faces share a map. Each row has its own silhouettes, paper
  // labels and gilt bands. Uprights and shelves keep depth at grazing angles.
  let seed = 4319
  const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const map = painted(1536, 768, (c, w, h) => {
    const colors = [
      '#1e3e45',
      '#863f2f',
      '#853946',
      '#faf5d7',
      '#396a5a',
      '#243554',
      '#9b875a',
      '#b65c39',
      '#31363c',
      '#b5a374',
      '#233346',
    ]
    c.fillStyle = '#142422'
    c.fillRect(0, 0, w, h)
    for (let row = 1; row <= 6; row++) {
      let tone = 0
      const bottom = (row * h) / 6 - 2
      for (let x = 1; x < w; ) {
        const width = 7 + Math.floor(12 * sample()),
          height = 78 + Math.floor(43 * sample())
        if (sample() < 0.57) tone = Math.floor(sample() * colors.length)
        c.fillStyle = colors[tone]
        c.fillRect(x, bottom - height, width, height)
        c.fillStyle = '#ffffff2c'
        c.fillRect(x + 1, bottom - height, 2, height)
        c.fillStyle = '#dbc593'
        for (const y of [5, 12, 18, 19, 23]) c.fillRect(x + 3, bottom - height + y, width - 5, 1)
        c.fillStyle = '#fcf6ed'
        const y = bottom - 14 - Math.floor(sample() * 8)
        c.fillRect(x, y, width, 13)
        c.fillStyle = '#453b35'
        for (const j of [2, 5, 8]) c.fillRect(x + 3, y + j, width - 6, 1)
        x += width + 1
        if (sample() < 0.024) x += 13 + Math.floor(sample() * 48)
      }
    }
  })
  return new MeshPhongMaterial({ map, ...uvFinish('panel', .0009), specular: 0x252220, shininess: 12 })
}

export function readingCase(k, x, z) {
  // Six shelves seen from both aisles, with broader flush end panels
  // than the metal racks on the collection floor.
  const f = k.fixture(x, z, 0)
  f.solid(0, 0, 3, 0.49)
  f.box(0, 1.11, 0, 2.967, 2.04, 0.418, '#e2d7bd', 'spines')
  for (const s of sides) {
    f.box(s * 1.49, 1.09, 0, 0.062, 2.163, 0.526, cherry, 'wood')
    f.box(s * 0.495, 1.09, 0, 0.038, 2.119, 0.494, oak, 'wood')
  }
  f.box(0, 0.061, 0, 3, 0.122, 0.498, '#58382a')
  for (let i = 1; i <= 6; i++) f.box(0, 0.09 + i * 0.34, 0, 3, 0.032, 0.502, oak)
  f.box(0, 2.153, 0, 3.06, 0.054, 0.556, oak, 'wood')
}

export function stack(k, x, z, yaw, w, low = false) {
  const { box, solid } = k.fixture(x, z, yaw)
  const h = low ? 1.66 : 2.15
  solid(0, 0, w, 0.65)
  box(0, h / 2 + 0.09, 0, w, h, 0.511, '#f8f8fa', 'spines')
  box(0, 0.072, 0, w, 0.144, 0.682, ink)
  const trim = low ? oak : steel
  for (let i = 0; i <= 6; i++) box(0, 0.09 + (i * h) / 6, 0, w + 0.034, 0.032, 0.645, trim)
  for (let i = 0; i <= 4; i++) box((i / 4 - 0.5) * w, h / 2 + 0.09, 0, 0.053, h + 0.04, 0.651, trim)
  for (const s of sides) {
    box((w / 2) * s, h / 2 + 0.09, 0, 0.049, h + 0.033, 0.661, trim)
    box((w / 2 + 0.028) * s, 1.46, 0, 0.025, 0.231, 0.351, '#526765')
    box((w / 2 + 0.044) * s, 1.46, 0, 0.009, 0.142, 0.277, '#e9e9d8')
  }
}

export function readingLamp(k, x, z, y = 0.795) {
  k.box(x, y + 0.013, z, 0.213, 0.026, 0.212, bronze, 'metal')
  k.drum(x, y + 0.241, z, 0.023, 0.482, 0.023, '#8b623f', 'metal')
  k.drum(x, y + 0.425, z, 0.41, 0.019, 0.41, '#fff3cf', 'light')
  k.drum(x, y + 0.444, z, 0.459, 0.017, 0.459, '#a15838', 'metal')
  k.oval(x, y + 0.455, z, 0.455, 0.113, 0.455, '#b16b50', 'metal')
  k.drum(x, y + 0.517, z, 0.028, 0.027, 0.041, bronze, 'metal')
}

// Normalized for the reading tables. The lamp and its shadow stay in
// register with the veneer, with no additional light per fixture.
export function lampFinish() {
  const map = painted(512, 256, (c, w, h) => {
    c.fillStyle = '#ba8560'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 4 ? '#58221711' : '#ffffc929'
      c.fillRect(((i * 47) % w) - 98, (i * 13.7) % h, 31 + (i % 183), 0.75)
    }
    for (let i = 1; i < 8; i++) {
      c.fillStyle = '#4822082e'
      c.fillRect(0, i * 32, w, 1)
    }
    pool(c, 256, 128, 185, 156, '#fff2cfa8')
    pool(c, 256, 128, 49, 49, '#4d230ba1')
  })
  return new MeshPhongMaterial({
    map,
    ...uvFinish('varnish', .00075),
    specular: 0x432e21,
    shininess: 29,
  })
}

export function oakDesk(k, x, z, w, d, lamp = true) {
  k.solid(x, z, w, d, false)
  k.contact(x, z, w, d, 0.235)
  k.box(x, 0.758, z, w, 0.065, d, lamp ? '#ffffff' : '#c4865d', lamp ? 'litOak' : 'wood')
  for (const s of sides) {
    k.box(x, 0.68, z + s * (d / 2 - 0.08), w - 0.14, 0.114, 0.065, cherry, 'wood')
    k.box(x + s * (w / 2 - 0.08), 0.68, z, 0.065, 0.114, d - 0.14, cherry, 'wood')
    for (const a of sides) {
      const v = z + s * (d / 2 - 0.086),
        u = x + a * (w / 2 - 0.086)
      k.box(u, 0.36, v, 0.091, 0.723, 0.091, oak, 'wood')
      k.contact(u, v, 0.114, 0.114, 0.54)
    }
  }
  if (lamp) {
    readingLamp(k, x, z)
    // Folded tabletop notices either side of the lamp. Wording is
    // illegible in the photos so keep the cards free of invented rules.
    for (const s of sides) {
      for (const a of sides)
        k.box(
          x + 0.298 * s,
          0.842,
          z + 0.223 * s + a * 0.028,
          0.163,
          0.113,
          0.005,
          '#faf6e8',
          'matte',
          0,
          -a * 0.533,
        )
    }
  }
}

export function readingChair(k, x, z, yaw) {
  chair(k, x, z, yaw, oak, true)
  k.box(x, 0.502, z, 0.424, 0.029, 0.368, '#603445', 'matte', yaw)
}

// Paired study carrels behind the lounge. Fit the wood screens seen in
// the study guide inside the north bays, clear of the stair landing.
export function readingCarrels(k) {
  for (const side of sides) {
    const x = side * 5.638,
      z = 7.077
    oakDesk(k, x, z, 1.293, 1.477, false)
    const f = k.fixture(x, z, 0)
    f.box(0, 1.088, 0, 1.247, 0.64, 0.061, cherry, 'wood')
    for (const s of sides) {
      f.box(0.621 * s, 1.082, 0, 0.049, 0.626, 1.371, oak, 'wood')
      f.box(0.621 * s, 1.402, 0, 0.052, 0.018, 1.389, cherry)
      f.box(0, 1.203, s * 0.192, 1.204, 0.043, 0.334, cherry, 'wood')
      f.box(0, 1.172, s * 0.261, 0.957, 0.029, 0.084, '#fff5d9', 'light')
      f.box(0.406, 0.883, s * 0.039, 0.156, 0.078, 0.038, '#342925')
      readingChair(k, x, z + 1.019 * s, s === 1 ? pi : 0)
    }
  }
}

// One gently folded blade turning down at the tip. The front and back
// have independent normals. Repeat the profile around the small pots.
function frond() {
  const vertices = []
  const rings = [
    [0, 0, 0.006],
    [0.035, 0.126, 0.015],
    [0.119, 0.266, 0.039],
    [0.232, 0.217, 0.028],
    [0.257, 0.109, 0],
  ]
  for (let i = 1; i < rings.length; i++) {
    const [x, y, w] = rings[i - 1],
      [u, v, d] = rings[i]
    for (const s of sides) {
      const a = [x, y, 0],
        b = [x, y - w * 0.29, s * w],
        c = [u, v - d * 0.29, s * d],
        e = [u, v, 0]
      vertices.push(...a, ...b, ...c, ...c, ...b, ...a)
      if (d) vertices.push(...a, ...c, ...e, ...e, ...c, ...a)
    }
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  shape.computeVertexNormals()
  return shape
}

// The library's March 2021 photo shows a narrow potting table below a
// roller shade and a desk for four. Which bay held it is an estimate.
export function windowDesk(k) {
  const { box, drum } = k
  const blade = k.profile('Fairchild leaves', 'matte', frond())
  const x = -5.61,
    z = 2.79
  oakDesk(k, x, z, 2.037, 1.278)
  for (const s of sides)
    for (const a of sides) readingChair(k, x + s * 0.51, z + a * 0.914, a > 0 ? pi : 0)
  // Wood dado and cap sit just below the sill.
  box(-7.345, 0.368, z, 0.084, 0.736, 3.473, oak, 'wood')
  box(-7.289, 0.712, z, 0.056, 0.061, 3.473, cherry, 'wood')
  box(-7.289, 0.055, z, 0.047, 0.107, 3.473, cherry, 'wood')
  oakDesk(k, -7.001, z, 0.414, 1.281, false)
  function pot(z, y, tone, stem = 0) {
    const tall = !y
    const u = -6.992
    const r = tall ? 0.23 : 0.158
    drum(u, y + r * 0.48, z, r, r * 0.96, r, tone)
    drum(u, y + r * 0.94, z, r * 1.11, r * 0.17, r * 1.11, tone)
    drum(u, y + r * 1.033, z, r * 0.922, 0.012, r * 0.922, '#493529')
    if (tall) {
      k.solid(u, z, r, r)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.399 + z,
          h = 1.034 - 0.068 * i + 0.146 * Math.sin(5 * z)
        k.oval(
          u + 0.093 * Math.sin(a),
          y + r + h * 0.461,
          z + 0.093 * Math.cos(a),
          0.073,
          h,
          0.033,
          ['#426a2f', '#81913b', '#294833'][i % 3],
          'matte',
          a,
          0.19 + 0.018 * i,
        )
      }
    } else {
      if (stem) drum(u, y + r + stem / 2, z, 0.02, stem + 0.015, 0.02, '#566039')
      for (let i = 0; i < 7; i++) {
        blade(
          u,
          y + r + stem * (1 - i * 0.097),
          z,
          ['#5a7d34', '#36542b', '#789549'][i % 3],
          i * 2.399 + z,
        )
      }
    }
  }
  pot(z - 0.418, 0.791, '#c58961', 0.081)
  pot(z, 0.791, '#babeb1')
  pot(z + 0.416, 0.791, '#8e5638', 0.247)
  pot(z - 1.156, 0, '#b28d5a')
  pot(z + 1.149, 0, '#ad7547')
}

export function monitor(f, x, y, z) {
  f.box(x, y + 0.025, z, 0.25, 0.032, 0.182, ink)
  f.box(x, y + 0.184, z, 0.044, 0.332, 0.051, ink)
  f.box(x, y + 0.348, z, 0.502, 0.33, 0.051, ink)
  f.box(x, y + 0.353, z + 0.028, 0.471, 0.279, 0.009, '#213240', 'light')
  f.box(x, y + 0.023, z + 0.236, 0.351, 0.028, 0.129, '#555351')
}

// One masked surface for the fine weave in the workstation and media
// room photos. Mip levels merge the openings into a continuous dark back.
export function wovenBack() {
  const map = painted(192, 192, (c) => {
    c.fillStyle = '#454549'
    c.fillRect(0, 0, 192, 192)
    for (let y = 3; y < 189; y += 6)
      for (let x = 3; x < 189; x += 6) {
        c.clearRect(x + (y % 12 < 6 ? 0 : 2), y, 3, 4)
      }
  })
  return new MeshLambertMaterial({ map, alphaTest: 0.43 })
}
export function taskChair(k, x, z, yaw, pad = '#8b3f69', padded = false) {
  const { box, rounded, solid } = k.fixture(x, z, yaw)
  solid(0, 0, 0.524, 0.528)
  rounded(0, 0.461, 0, 0.496, 0.086, 0.463, pad)
  box(0, 0.237, 0, 0.066, 0.433, 0.065, ink)
  for (let i = 0; i < 5; i++) {
    const t = (2 * pi * i) / 5
    box(0.122 * Math.sin(t), 0.075, 0.122 * Math.cos(t), 0.036, 0.046, 0.253, ink, 'matte', t)
    box(0.229 * Math.sin(t), 0.042, 0.229 * Math.cos(t), 0.058, 0.073, 0.054, ink, 'matte', t)
  }
  for (const s of sides) {
    box(0.21 * s, 0.71, -0.231, 0.028, 0.5, 0.046, ink, 'matte', 0, -0.115)
    box(0.242 * s, 0.54, 0.038, 0.025, 0.225, 0.027, ink)
    box(0.242 * s, 0.655, 0.019, 0.044, 0.041, 0.236, ink)
  }
  if (padded) rounded(0, 0.753, -0.227, 0.465, 0.477, 0.113, pad, 'matte', 0, -0.115)
  else box(0, 0.739, -0.229, 0.414, 0.447, 0.017, '#b7b7bc', 'weave', 0, -0.115)
  for (const s of sides)
    box(s * 0.095, 0.742, -0.267, 0.044, 0.464, 0.04, '#23272b', 'matte', 0, -0.115, -s * 0.433)
  box(0, 0.967, -0.256, 0.448, 0.034, 0.047, ink)
  k.seats.push({ x, z, y: 1.19, yaw: pi - yaw })
}

export function printer(k, x, z, yaw) {
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, 0.692, 0.709)
  f.box(0, 0.435, 0, 0.672, 0.824, 0.682, '#e7e4db')
  for (let i = 0; i < 3; i++) {
    f.box(0, 0.138 + i * 0.16, 0.347, 0.628, 0.151, 0.043, '#cbcac4')
    f.box(0, 0.181 + i * 0.16, 0.373, 0.195, 0.023, 0.026, ink)
  }
  f.box(-0.082, 0.649, 0.346, 0.492, 0.175, 0.044, '#2d3331')
  f.box(0, 0.904, -0.031, 0.709, 0.108, 0.649, '#868e8f')
  f.box(0.01, 1.016, -0.073, 0.546, 0.142, 0.438, '#dcd8ce')
  f.box(0.149, 0.916, 0.394, 0.28, 0.178, 0.05, ink, 'matte', 0, -0.57)
  f.box(0.149, 0.938, 0.426, 0.238, 0.127, 0.019, '#638684', 'light', 0, -0.57)
  f.box(-0.055, 1.093, -0.073, 0.32, 0.018, 0.24, '#faf8f3')
}

function selfCheck(frame, x) {
  const f = frame.at(x, -3.41)
  f.solid(0, 0, 1.36, 0.701)
  f.box(0, 0.49, 0, 1.3, 0.98, 0.635, cherry, 'wood')
  f.box(0, 1, 0, 1.39, 0.071, 0.734, '#d6c7a8')
  monitor(f, 0, 1.034, -0.048)
  frame.sign(f, 'Self checkout', 0, 0.792, 0.325, 1.02, 0.186)
}

function circulation(frame) {
  const f = frame.at(-5.58, 2.39, pi)
  f.solid(0, 0, 3.56, 2.27)
  f.box(0, 0.47, 0.72, 3.53, 0.926, 0.694, oak, 'wood')
  f.box(0, 0.996, 0.72, 3.66, 0.131, 0.809, '#cec2a3')
  f.box(0.17, 0.49, -0.486, 3.19, 0.949, 1.618, cherry, 'wood')
  f.box(0.17, 0.962, -0.486, 3.26, 0.069, 1.606, oak, 'wood')
  f.box(0.16, 0.974, 1.139, 2.59, 0.069, 0.047, '#f6d89f', 'light')
  f.box(1.231, 0.705, 1.074, 0.716, 0.141, 0.015, ink)
  frame.sign(f, 'Book return', 1.231, 0.516, 1.085, 0.768, 0.158)
  frame.sign(f, 'Circulation', -0.446, 0.594, 1.087, 1.268, 0.256)
  monitor(f, -0.601, 1.002, -0.26)
  const rear = frame.at(-5.6, 4.554, pi)
  frame.sign(rear, 'Closed reserves', 0, 2.33, 0.038, 1.61, 0.264)
  f.solid(0.17, -1.6, 3.19, 1.61)
  for (const s of sides) selfCheck(frame, s * 4.16)
  // Bowed face of the information station with a short straight return.
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.115,
      x = 3.11 * Math.sin(a),
      z = -5.73 + 3.07 * Math.cos(a)
    const bay = frame.at(x, z, a)
    bay.box(0, 0.463, 0, 0.368, 0.926, 0.4, cherry, 'wood')
    bay.box(0, 0.98, 0, 0.386, 0.111, 0.554, '#d3b891')
    bay.box(0, 0.867, 0.211, 0.394, 0.026, 0.03, '#f7d38a', 'light')
  }
  const desk = frame.at(0, -4.026)
  desk.solid(0, 0.167, 3.88, 2.53)
  desk.box(0, 0.483, 0.17, 3.285, 0.963, 1.842, oak, 'wood')
  desk.box(0, 0.983, 0.148, 3.387, 0.073, 1.857, '#c5ae90')
  desk.box(0, 0.569, 1.591, 1.536, 0.347, 0.058, '#4b4b42')
  frame.sign(desk, 'Information', 0, 0.569, 1.625, 1.525, 0.335)
  monitor(desk, 0.85, 1.025, 0.374)
}

// Caltech locates both quiet booths on the north side. This wall,
// the opening swing and the footprint are fitted to the reading aisle.
function quietBooths(k) {
  const frost = '#e6e5df',
    felt = '#aea9a4',
    z = -17.144
  for (const [x, open] of [
    [-4.174, false],
    [-2.83, true],
  ]) {
    const f = k.fixture(x, z, 0)
    for (const s of sides) {
      f.box(s * 0.617, 1.131, 0, 0.087, 2.252, 1.302, frost)
      f.solid(s * 0.617, 0, 0.087, 1.302, false)
      f.box(s * 0.569, 1.124, 0, 0.027, 2.097, 1.194, felt)
      f.box(0, 1.128 + s * 1.078, 0, 1.225, 0.095, 1.299, frost)
      f.drum(s * 0.287, 2.154, 0, 0.134, 0.034, 0.134, '#f1f9ff', 'light')
    }
    f.box(0, 1.12, -0.604, 1.212, 2.248, 0.087, '#c9c6c1')
    f.solid(0, -0.604, 1.212, 0.087, false)
    f.box(0, 0.107, 0, 1.147, 0.033, 1.203, '#505052')
    f.box(-0.375, 1.094, -0.118, 0.38, 0.086, 0.722, frost)
    f.box(-0.535, 1.329, -0.268, 0.037, 0.094, 0.195, ink)
    f.solid(-0.375, -0.118, 0.38, 0.722, false)
    for (let i = 0; i < 5; i++)
      f.box(-0.544, 0.294 + i * 0.024, -0.19, 0.032, 0.012, 0.251, '#5c5c5d')
    f.drum(0.162, 0.172, -0.106, 0.38, 0.041, 0.38, '#b3b0ad', 'metal')
    f.drum(0.162, 0.427, -0.106, 0.054, 0.506, 0.054, '#a3a6a5', 'metal')
    f.drum(0.162, 0.677, -0.106, 0.367, 0.081, 0.367, '#444041')
    f.solid(0.162, -0.106, 0.319, 0.328, false)
    if (open) {
      // Stay inside the reveal of the open door. The next aisle is within
      // reach of the stool but separated from it by a full-height wall.
      k.seats.push({
        x: x + 0.162,
        z: z - 0.106,
        y: 1.37,
        yaw: -pi / 2,
        approach: [x - 0.51, z + 0.27, x + 0.51, z + 0.9],
      })
    }
    const door = open ? k.fixture(x - 0.563, z + 1.221, -pi / 2) : k.fixture(x, z + 0.656, 0)
    door.box(0, 1.112, 0, 1.096, 2.016, 0.029, '#cddcd9', 'glass')
    door.solid(0, 0, 1.149, 0.059, false)
    for (const s of sides) {
      door.box(0.548 * s, 1.108, 0, 0.047, 2.095, 0.061, frost)
      door.box(0, 1.108 + s * 1.017, 0, 1.091, 0.068, 0.061, frost)
      door.box(0.466, 1.033, 0.088 * s, 0.191, 0.028, 0.031, '#999793', 'metal')
    }
    door.box(0.501, 1.033, 0, 0.044, 0.163, 0.172, ink)
  }
}

// Stair plaque, sconce, clock and portrait display, all facing east.
// Sizes and positions are estimated from the campus tour at 1015.38s.
// Wall-mounted above the floor, so no footprints or contact shadows.
function lobbyFixtures({ box, drum }) {
  box(-2.19, 1.54, 4.75, 0.025, 0.288, 0.229, '#e7e4db')
  // Numeral 1 only: stem, foot and the flag to the reader's left.
  box(-2.1765, 1.537, 4.75, 0.002, 0.15, 0.022, ink)
  box(-2.1765, 1.462, 4.75, 0.002, 0.018, 0.076, ink)
  box(-2.1765, 1.595, 4.772, 0.002, 0.018, 0.047, ink, 'matte', 0, 0.62)

  box(-2.159, 2.115, 4.75, 0.09, 0.288, 0.188, '#ffe5b4', 'light')
  for (const s of sides) box(-2.159, 2.115 + s * 0.15, 4.75, 0.094, 0.012, 0.194, ink)

  // Drums roll onto the x axis to make the round clock face.
  drum(-7.353, 2.04, 1.59, 0.32, 0.056, 0.32, ink, 'matte', 0, 0, pi / 2)
  drum(-7.324, 2.04, 1.59, 0.282, 0.002, 0.282, '#f4f1e6', 'matte', 0, 0, pi / 2)
  // Bars tipped about x, measured from twelve towards the reader's left.
  const mark = (angle, radius, length, width) =>
    box(
      -7.322,
      2.04 + radius * Math.cos(angle),
      1.59 + radius * Math.sin(angle),
      0.002,
      length,
      width,
      ink,
      'matte',
      0,
      angle,
    )
  for (let i = 0; i < 12; i++) mark((i * pi) / 6, 0.118, 0.022, 0.006)
  // A static ten past ten.
  mark(pi / 3, 0.032, 0.076, 0.012)
  mark(-pi / 3, 0.048, 0.106, 0.008)

  box(-7.351, 1.87, 2.163, 0.074, 0.961, 0.554, ink)
  box(-7.313, 1.87, 2.163, 0.002, 0.915, 0.508, '#dce8ee', 'light')
  // Only rows of colored cards read through the defocus; no wording.
  const tones = ['#6f93ad', '#b98567', '#8aa486']
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 3; i++)
      box(
        -7.311,
        2.08 - row * 0.235,
        2.163 + (i - 1) * 0.154,
        0.002,
        0.175,
        0.128,
        tones[(row + i) % 3],
        'light',
      )
}

export function serviceFloor(k, frame) {
  lobbyFixtures(k)
  quietBooths(k)
  circulation(frame)
  for (const x of [5.03, 6.383]) printer(k, x, 2.393, pi)
  frame.sign(frame.at(5.69, 4.54, pi), 'Printers', 0, 2.36, 0.064, 1.34, 0.234)
  for (const s of sides) {
    const x = 3.98 * s
    for (const [z, tag] of [
      [-8.83, 'Reference'],
      [-13.42, s > 0 ? 'Reference' : 'Socialist Club'],
    ]) {
      const n = z === -8.83 && s < 0 ? 'Alpine' : tag
      stack(k, x, z, pi / 2, 3.49, true)
      frame.sign(frame.at(x, z + 1.815), n, 0, 1.46, 0.018, 0.604, 0.144)
      oakDesk(k, s * 1.42, z + (z === -8.83 ? 0.51 : -0.35), 1.41, 1.074, false)
      for (const side of sides)
        chair(
          k,
          s * 1.42,
          z + (z === -8.83 ? 0.51 : -0.35) + side * 0.84,
          side === 1 ? pi : 0,
          oak,
          true,
        )
    }
  }
  oakDesk(k, 0, -11.04, 1.42, 1.054, false)
  for (const s of sides) chair(k, 0, -11.04 + s * 0.829, s === 1 ? pi : 0, oak, true)
  for (const z of [-8.12, -10.99, -13.86]) {
    oakDesk(k, 6.057, z, 1.51, 1.19, false)
    for (const s of sides)
      for (const t of sides) chair(k, 6.057 + t * 0.381, z + s * 0.86, s === 1 ? pi : 0, oak, true)
  }
  for (const x of [4.95, 6.78, -6.77]) {
    oakDesk(k, x, -5.026, 1.039, 0.82, false)
    monitor(frame.at(x, -5.11, pi), 0, 0.797, 0.029)
    chair(k, x, -5.811, 0, oak, true)
  }
  for (const z of [-7.16, -9.12, -14.07]) bench(k, -6.61, z, 0.933, pi / 2 + 0.31, '#c7975b', 1)
  for (let i = -1; i <= 1; i++) {
    const z = -11.22 + 0.588 * i
    k.box(-6.405, 0.49, z, 1.44, 0.98, 0.357, oak, 'wood')
    for (const y of [0.541, 0.92])
      for (let j = -1; j <= 1; j++)
        k.box(
          -6.405 + 0.393 * j,
          y,
          z + 0.197,
          0.297,
          0.361,
          0.046,
          ['#6b8385', '#ad895f', '#93a395'][j + 1],
          'matte',
          0,
          -0.21,
        )
    k.solid(-6.405, z, 1.42, 0.394)
  }
  oakDesk(k, -5.54, -18.971, 1.72, 1.31, false)
  for (const s of sides) chair(k, -5.54, -18.971 + s * 0.947, s === 1 ? pi : 0, oak, true)
  for (let i = 0; i < 8; i++)
    k.box(
      -6.03 + (i % 4) * 0.294,
      0.795,
      -19.12 + 0.311 * (i >> 2),
      0.292,
      0.01,
      0.309,
      ['#ba8458', '#607b78', '#987850', '#677c82'][i % 4],
    )
  frame.sign(frame.at(-5.5, -20.865), 'Puzzle corner', 0, 1.956, 0.028, 1.535, 0.291)
}

export function stackFloor(k, frame) {
  for (const s of sides) {
    for (let i = 0; i < 9; i++) stack(k, s * 2.781, -13.771 + 2.008 * i, 0, 4.319)
    for (const x of [1.2, 4.42]) k.box(s * x, 0.007, -5.78, 0.066, 0.014, 17.1, '#949897', 'metal')
    for (const z of [-13.771, -7.747, -1.723, 2.293]) {
      const f = frame.at(s * 0.584, z, (-s * pi) / 2)
      frame.sign(f, s < 0 ? 'RC – QD' : 'RV – ZA', 0, 1.46, 0.024, 0.39, 0.131)
    }
    for (let i = 0; i < 5; i++) {
      const z = -12.767 + i * 2.008,
        x = 6.85 * s
      oakDesk(k, x, z, 0.775, 1.901, false)
      k.box(x, 0.745, z - 0.955, 0.83, 1.484, 0.071, oak, 'wood')
      k.solid(x, z - 0.955, 0.83, 0.071)
      chair(k, s * 6.124, z, (s * pi) / 2, ink)
      if (i % 2 === 0) monitor(frame.at(s * 6.92, z, (-s * pi) / 2), 0, 0.797, 0)
    }
    for (const z of s === 1 ? [6.749, 12.784] : [7.632, 11.955]) {
      oakDesk(k, s * 5.825, z, 0.852, 2.58, false)
      for (let i = -1; i <= 1; i++)
        for (const b of sides)
          chair(k, s * 5.825 + b * 0.662, z + 0.829 * i, (-b * pi) / 2, oak, true)
    }
  }
  // Silent study at the south end. Six individual desks and the four
  // against the back of 220 face in the same direction as the plan.
  for (const z of [16.41, 19.1]) {
    const x = 1.91
    oakDesk(k, x, z, 2.628, 1.041, false)
    for (let i = -1; i <= 1; i++)
      for (const b of sides) chair(k, x + i * 0.768, z + 0.793 * b, b === 1 ? pi : 0, oak, true)
  }
  for (const x of [-6.87, -5.765, -4.66, -3.555]) {
    oakDesk(k, x, 15.547, 1.084, 0.926, false)
    chair(k, x, 16.29, pi, oak, true)
  }
  for (const z of [17.976, 19.662])
    for (const x of [-5.94, -3.831, -1.723]) {
      oakDesk(k, x, z, 1.351, 0.74, false)
      chair(k, x, z + 0.664, pi, oak, true)
    }
  for (const z of [-1.876, 1.217]) {
    oakDesk(k, 6.432, z, 0.957, 1.976, false)
    for (const s of sides) chair(k, 6.432, z + s * 1.278, s === 1 ? pi : 0, oak, true)
  }
  oakDesk(k, -6.341, -19.349, 1.12, 1.793, false)
  for (const s of sides) chair(k, -6.341, -19.349 + 1.194 * s, s === 1 ? pi : 0, oak, true)
  frame.sign(frame.at(3.16, 2.672), 'Folios', 0, 1.6, 0, 1, 0.193)
  frame.sign(frame.at(0, 13.594), 'Silent study', 0, 2.329, 0.026, 1.402, 0.23)
}
