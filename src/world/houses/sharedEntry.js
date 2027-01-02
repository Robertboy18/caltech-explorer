import * as T from 'three'
import {
  clockCenter,
  front,
  pageDoor,
  lloydDoor,
  officeDoor,
  notice,
  soffit,
  stairZ,
  stations,
} from './northPorch'
import { vines } from '../grounds/walkDetails'

const iron = '#383331',
  stone = '#e3d8c8',
  oak = '#997151',
  dark = '#543e2e'
const circle = new T.CylinderGeometry(1, 1, 1, 48)
const { PI, sin, cos } = Math

// The porch faces south and the Throop clock faces north. Both share the HUD minute.
export function porchClock(scene, center = clockCenter, yaw = 0, size = 1) {
  const group = new T.Group()
  group.position.set(...center)
  group.rotation.y = yaw
  group.scale.setScalar(size)
  const material = new T.MeshLambertMaterial({ color: 0x302b26 })
  function hand(length, width, z) {
    const geo = new T.BoxGeometry(width, length, 0.009)
    geo.translate(0, length * 0.35, z)
    const arm = new T.Mesh(geo, material)
    group.add(arm)
    return arm
  }
  const small = hand(0.25, 0.018, 0.026),
    large = hand(0.358, 0.012, 0.043)
  scene.add(group)
  return (hour, minute) => {
    const within = ((minute % 60) + 60) % 60
    large.rotation.z = (-PI * within) / 30
    small.rotation.z = (-PI * ((hour % 12) + within / 60)) / 6
  }
}

function fascia(b) {
  const [x, y, z] = clockCenter
  const rim = '#7b4b31'
  function disc(r, d, depth, c) {
    b.shape(circle, x, y, z + depth, r, d, r, c, 0, 0, PI / 2)
  }
  disc(0.431, 0.179, -0.089, '#4c382e')
  disc(0.419, 0.071, -0.025, rim)
  disc(0.393, 0.046, -0.006, '#3d312b')
  disc(0.376, 0.028, 0.006, '#e6e3da')
  disc(0.026, 0.047, 0.041, rim)
  for (let i = 0; i < 60; i++) {
    const a = (i * PI) / 30,
      major = i % 5 === 0
    const r = major ? 0.326 : 0.344
    b.box(
      x + r * sin(a),
      y + r * cos(a),
      z + 0.022,
      major ? 0.012 : 0.004,
      major ? 0.069 : 0.022,
      0.004,
      iron,
      0,
      -a,
    )
  }
  for (let i = 0; i < 15; i++) {
    const u = 186.56 + i * 3.24
    b.box(u, 2.746, front + 0.002, 0.019, 1.073, 0.008, '#957960')
  }
  b.box(209.247, 2.239, front - 0.008, 45.491, 0.055, 0.045, '#c8b69c')
  for (let i = 0; i < 20; i++) {
    const X = 187.713 + i * 2.243
    b.box(X, soffit - 0.009, 84.844, 0.337, 0.027, 0.291, '#604c38')
    b.box(X, soffit - 0.024, 84.844, 0.243, 0.014, 0.226, '#fff4d5')
  }
  b.box(205.945, soffit - 0.138, 81.587, 18.871, 0.286, 0.361, '#a38b70')
  for (const u of [200.021, 204.465, 208.9, 213.38])
    b.box(u, soffit - 0.083, 83.13, 0.165, 0.17, 3.108, '#b59a7c')
}

// The alternating round and triangular openings show on both sides of
// the screen. Model the webs so sunlight can reach the pavement behind.
function screen(b, x, y, z, width, height, rows) {
  const cols = Math.round(width / 0.442),
    w = width / cols,
    h = height / rows
  for (let j = 0; j <= rows; j++) b.box(x, y + j * h, z, width, 0.032, 0.163, stone)
  for (const u of [-1, 1])
    b.box(x + u * width * 0.5, y + height / 2, z, 0.047, height, 0.173, stone)
  const r = h * 0.372
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const X = x + (i + 0.5 - cols / 2) * w,
        Y = y + (j + 0.5) * h
      for (let k = 0; k < 10; k++) {
        const a = (PI * k) / 5
        b.box(X + sin(a) * r, Y + cos(a) * r, z, 0.711 * r, 0.034, 0.151, stone, 0, -a)
      }
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const dx = w * 0.5 - r * 0.82,
            dy = h * 0.436
          b.box(
            X + s * (w * 0.5 - dx * 0.5),
            Y + t * h * 0.218,
            z,
            Math.hypot(dx, dy) + 0.014,
            0.029,
            0.145,
            stone,
            0,
            s * t * Math.atan2(dy, dx),
          )
        }
    }
}

function notices(b, ground) {
  const { x, z, width, benchZ, seatHeight } = notice,
    y = ground(x, benchZ)
  screen(b, x, y - 0.079, z, width, 2.48, 9)
  const post = (u, v, d, w, h, r, c) => b.box(x + u, y + v, z + d, w, h, r, c)
  const paper = ['#d3d3c6', '#cbc1ae', '#8baeb8', '#e6dabc', '#a69891', '#ceb29e', '#91a59b']
  // Four glazed cases in the eastbound view. Give the sheets different
  // sizes and margins without reproducing private notices or event names.
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 0.947
    post(u, 1.544, 0.154, 0.936, 1.177, 0.169, dark)
    post(u, 1.544, 0.244, 0.834, 1.079, 0.024, i === 3 ? '#68716f' : '#85796a')
    if (i === 3) continue
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const n = i * 9 + row * 3 + col
        if (n % 11 === 5 || n === 4 || n === 23) continue
        const X = x + u + (col - 1) * 0.26 + 0.009 * sin(n * 123)
        const Y = y + 1.55 + (row - 1) * 0.342 + 0.01 * cos(n * 167)
        const h = 0.242 + 0.069 * cos(23 * n)
        const sheet = (v, w, h, d, c) =>
          b.quad(
            [X - w / 2, Y + v - h / 2, z + d],
            [X + w / 2, Y + v - h / 2, z + d],
            [X + w / 2, Y + v + h / 2, z + d],
            [X - w / 2, Y + v + h / 2, z + d],
            c,
          )
        const w = 0.203 + 0.035 * sin(n * 32)
        sheet(0, w, h, 0.26, paper[(n * 11) % 7])
        sheet(h * 0.338, w * 0.821, 0.019, 0.263, n % 2 ? '#786860' : '#637888')
        if (n % 3 === 0) sheet(0.008, w * 0.823, 0.116, 0.264, n % 2 ? '#81969c' : '#aa9484')
        else
          for (let l = 0; l < 3; l++)
            sheet(h * (0.178 - 0.126 * l), w * (0.61 + 0.1 * cos(n + l)), 0.009, 0.264, '#837967')
        sheet(-h * 0.352, w * 0.529, 0.013, 0.264, '#686760')
      }
    }
  }
  post(1.675, 0.376, 0.528, 0.684, 0.971, 0.57, '#7b796f')
  post(1.675, 0.872, 0.528, 0.693, 0.046, 0.587, '#65625d')
  // The metal letter boxes face the inner passage.
  post(0, 0.936, -0.414, 3.941, 2.225, 0.645, '#443832')
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 6; j++) {
      const u = (i - 5.5) * 0.32,
        v = 0.394 + j * 0.292
      post(u, v, -0.746, 0.31, 0.282, 0.032, '#8e7355')
      post(u, v + 0.059, -0.767, 0.175, 0.017, 0.018, '#433832')
      post(u + 0.099, v - 0.071, -0.772, 0.037, 0.042, 0.017, '#c8b78b')
    }
  // The bench sits free of the case and its back is open between slats.
  b.bench(x, benchZ, y + seatHeight, 1.918, 0.545, 0)
  for (let i = 0; i < 5; i++)
    b.box(x, y + seatHeight - 0.023, benchZ - 0.186 + i * 0.093, 1.827, 0.046, 0.082, oak)
  for (const v of [0.51, 0.876]) b.box(x, y + v, benchZ - 0.256, 1.849, 0.076, 0.058, oak)
  for (let i = -7; i <= 7; i++)
    b.box(x + i * 0.112, y + 0.686, benchZ - 0.256, 0.071, 0.374, 0.042, oak)
  for (const s of [-1, 1]) {
    const u = x + s * 0.907
    b.box(u, y + 0.341, benchZ + 0.193, 0.068, 0.734, 0.071, oak)
    b.box(u, y + 0.436, benchZ - 0.245, 0.069, 0.949, 0.068, oak)
    b.box(u, y + 0.719, benchZ, 0.073, 0.061, 0.582, oak)
    b.box(u, y + 0.383, benchZ, 0.075, 0.089, 0.573, dark)
  }
}

function recycling(b, ground) {
  const colors = ['#2076a3', '#524c4b', '#71a241'],
    body = '#45454a'
  for (const [i, x] of stations.entries()) {
    const y = ground(x, 85.325)
    b.box(x, y + 0.52, 85.325, 0.697, 1.258, 0.616, body)
    b.box(x, y + 1.151, 85.325, 0.713, 0.079, 0.683, '#353335')
    b.box(x, y + 0.547, 85.637, 0.638, 1.096, 0.024, '#5e6065')
    b.box(x, y + 0.958, 85.655, 0.581, 0.228, 0.021, colors[i])
    if (i === 0) b.shape(circle, x, y + 0.951, 85.67, 0.072, 0.015, 0.072, '#141517', 0, 0, PI / 2)
    else b.box(x, y + 0.969, 85.672, 0.421, i === 1 ? 0.108 : 0.052, 0.012, '#1e1e21')
    b.box(x - 0.223, y + 0.754, 85.663, 0.092, 0.042, 0.022, '#242529')
  }
}

function terrace(b, ground) {
  const y = ground(226.11, 88.62)
  b.box(226.431, y + 1.013, 88.571, 0.06, 1.537, 1.344, '#716053')
  for (let i = 0; i < 11; i++)
    b.box(226.466, y + 1.01, 87.989 + i * 0.117, 0.029, 1.503, 0.11, i % 3 ? '#987e68' : '#89725b')
  for (const [v, h, w, c] of [
    [88.49, 1.46, 0.248, '#c8cecc'],
    [88.862, 1.197, 0.232, '#bcc8cf'],
    [88.137, 1.353, 0.221, '#e1c492'],
  ])
    b.box(226.49, y + h, v, 0.012, w * 1.326, w, c)
  vines(b, 222.31, 2.245, front - 0.046, 9.836, 0.424)
  // Old wood winds up two supports, with dense overlapping live shoots
  // casting a ragged edge and a few much longer runners below the fascia.
  for (let i = 0; i < 54; i++) {
    const x = 222.251 + i * 0.182
    const z = front + 0.16 + 0.096 * sin(i * 3.49)
    const bottom = 1.731 + 0.094 * sin(i * 0.622) + 0.086 * cos(i * 8.7)
    b.steps.shrubs.push([x, bottom, z, 0.883 + 0.108 * cos(i * 2.74), 0.697, 0.18 * sin(i * 9)])
    if (i % 3 === 1)
      b.steps.shrubs.push([
        x + 0.055,
        bottom + 0.153,
        z + 0.211,
        0.56 + 0.153 * sin(45 * i),
        0.481,
        2.693,
      ])
  }
  for (const x of [226.97, 231.23]) {
    for (let i = 0; i < 15; i++)
      b.box(
        x + 0.136 * cos(i),
        0.543 + i * 0.113,
        85.518 + 0.135 * sin(i),
        0.068,
        0.268,
        0.064,
        '#6c5135',
        i,
        0.447,
      )
    for (let i = 0; i < 10; i++)
      b.steps.shrubs.push([
        x + 0.105 * cos(i * 3.7),
        1.243 + i * 0.095,
        85.677 + 0.194 * sin(i * 3.7),
        0.485,
        0.447 + 0.105 * sin(i),
        0.24,
      ])
  }
  // Narrow return with dark-framed terrace glazing, seen beneath the vine.
  for (let i = 0; i < 6; i++) {
    const x = 222.897 + i * 1.439
    // The office doors take the two bays next to the terrace wall.
    if (Math.abs(x - officeDoor[0]) < 1.4) continue
    b.box(x, 0.104, 84.052, 1.438, 2.97, 0.218, iron)
    b.box(x, 0.177, 84.176, 1.36, 2.606, 0.06, '#47585d')
    b.box(x, 0.862, 84.218, 1.384, 0.041, 0.071, iron)
  }
  b.contacts.box(226.495, 84.093, 8.732, 0.292, 0, -1.63, 1.627)
}

export function sharedEntry(b, ground, sign) {
  const y = ground(199.4, stairZ)
  const box = (x, v, z, w, h, d, c) => b.box(x, y + v, z, w, h, d, c)
  function pair(x, z, base, name) {
    const pane = '#485759'
    const height = Math.min(soffit - base - 0.433, 2.755)
    b.box(x, base + height / 2, z, 2.584, height, 0.12, iron)
    for (const s of [-1, 1]) {
      const X = x + s * 0.611
      b.box(X, base + height / 2, z + 0.076, 1.148, height - 0.237, 0.042, pane)
      b.box(X, base + 0.988, z + 0.12, 1.17, 0.076, 0.06, iron)
      b.box(X, base + height - 0.524, z + 0.12, 1.169, 0.044, 0.058, iron)
      b.box(x + s * 0.14, base + 1.11, z + 0.198, 0.038, 0.466, 0.052, '#9c8972')
    }
    sign(
      x,
      z + 0.03,
      base - ground(x, z + 0.03) + height + 0.207,
      1.91,
      name,
      0,
      stone,
      iron,
      0.293,
    )
  }
  pair(...pageDoor, y + 0.9, 'PAGE HOUSE')
  pair(...lloydDoor, ground(lloydDoor[0], 84.5), 'LLOYD HOUSE')
  const [officeX, officeZ] = officeDoor,
    floor = ground(officeX, 84.5)
  pair(officeX, officeZ, floor, 'OFFICE')
  // Name plate at eye level on the glazed bay left of the leaves.
  const plateX = officeX - 1.86,
    plateZ = officeZ + 0.11
  sign(plateX, plateZ, floor - ground(plateX, plateZ) + 1.55, 0.84, 'TOM MANNION', 0, stone, iron, 0.15)
  fascia(b)
  screen(b, 191.577, -0.697, 85.917, 5.027, 2.913, 11)
  notices(b, ground)
  recycling(b, ground)
  terrace(b, ground)
  for (const side of [-1, 1]) {
    for (const v of [0.18, 2.09, 2.35]) box(204.55 + side * 5.95, v, 77.35, 9.5, 0.061, 0.08, iron)
    for (let i = 0; i <= 60; i++)
      box(
        204.55 + side * (1.2 + (i * 9.5) / 60),
        1.19,
        77.35,
        i % 12 ? 0.035 : 0.115,
        2.55,
        0.09,
        iron,
      )
    // Open leaves folded back into the court.
    const x = 204.55 + side * 1.2
    for (const v of [0.18, 2.35]) box(x, v, 76.75, 0.09, 0.07, 1.2, iron)
    for (let i = 1; i <= 8; i++) box(x, 1.22, 77.35 - i * 0.15, 0.055, 2.35, 0.055, iron)
  }
}
