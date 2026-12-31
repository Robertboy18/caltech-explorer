const pi = Math.PI
const sides = [-1, 1]
const oak = '#dca35c',
  red = '#a5232f',
  black = '#1d1c1d'

// Three parallel runs follow the March 30, 2022 Housing photograph. Positions,
// sizes and the split into tables are estimates. Each number is the chair
// count along one side of a table, from north to south. Leave an aisle
// straight in from the doors, with the western run close to the windows.
const runs = [
  { x: -4.04, chairs: [5, 4, 5] },
  { x: -1.38, chairs: [4, 4, 4] },
  { x: 2.55, chairs: [5, 4, 5] },
]
const north = -9.3,
  south = 7.9
// The gaps line up across the runs, leaving two aisles from wall to wall.
const gap = 1.2
const width = 0.9
const reach = 0.71

function trestleTable(k, x, z, length) {
  const { box } = k
  k.solid(x, z, width, length, false, 0, 0.805)
  k.contact(x, z, width, length, 0.17)
  box(x, 0.775, z, width, 0.06, length, oak, 'wood')
  for (const t of [-0.36, 0, 0.36]) {
    const v = z + t * length
    box(x, 0.035, v, 0.66, 0.07, 0.09, oak, 'wood')
    box(x, 0.3825, v, 0.12, 0.625, 0.08, oak, 'wood')
    box(x, 0.72, v, 0.7, 0.05, 0.08, oak, 'wood')
  }
  box(x, 0.36, z, 0.035, 0.11, 0.72 * length, oak, 'wood')
}

// The front is along +z. Crossed legs carry the seat, and the front pair
// bends at the seat into the arch around the back pad.
function foldingChair(k, x, z, yaw) {
  const { box, rounded, solid } = k.fixture(x, z, yaw)
  const tube = 0.022
  const bar = (u, y0, v0, y1, v1) =>
    box(
      u,
      (y0 + y1) / 2,
      (v0 + v1) / 2,
      tube,
      Math.hypot(y1 - y0, v1 - v0),
      tube,
      black,
      'metal',
      0,
      Math.atan2(v1 - v0, y1 - y0),
    )
  solid(0, 0, 0.46, 0.46, true, 0.882)
  rounded(0, 0.45, 0.01, 0.4, 0.05, 0.4, red, 'upholstery')
  rounded(0, 0.69, -0.2, 0.39, 0.2, 0.035, red, 'upholstery', 0, -0.132)
  for (const s of sides) {
    bar(s * 0.205, 0.01, 0.2, 0.46, -0.17)
    bar(s * 0.205, 0.46, -0.17, 0.8, -0.215)
    bar(s * 0.18, 0.01, -0.215, 0.43, 0.12)
    box(s * 0.17, 0.835, -0.22, tube, 0.115, tube, black, 'metal', 0, -0.132, (s * pi) / 4)
  }
  box(0, 0.87, -0.224, 0.29, tube, tube, black, 'metal')
  box(0, 0.09, -0.151, 0.36, tube, tube, black, 'metal')
  k.seats.push({ x, z, y: 1.19, yaw: pi - yaw })
}

/** Furnishes Fleming's dining hall with nine trestle tables and 80 seats. */
export function flemingDining(k) {
  for (const { x, chairs } of runs) {
    const length = (south - north - gap * (chairs.length - 1)) / chairs.length
    chairs.forEach((count, i) => {
      const start = north + i * (length + gap)
      trestleTable(k, x, start + length / 2, length)
      const pitch = length / count
      for (const a of sides)
        for (let j = 0; j < count; j++)
          foldingChair(k, x + a * reach, start + (j + 0.5) * pitch, (-a * pi) / 2)
    })
  }
}

// The 2022 Housing view places a pale varsity F high and well off center.
// Model the strokes so the red wall continues through the gaps at night.
export function endWall({ box, w, d, h }) {
  box(0, h / 2, -d + 0.03, 2 * w, h, 0.09, '#b0252e')
  box(0, 0.655, -d + 0.112, 2 * w - 0.21, 1.31, 0.073, '#654235', 'wood')
  box(0, 1.33, -d + 0.124, 2 * w - 0.21, 0.04, 0.098, '#825438', 'wood')
  const stroke = (left, bottom, width, height) =>
    box(
      -4.49 + left + width / 2,
      3.05 + bottom + height / 2,
      -d + 0.117,
      width,
      height,
      0.084,
      '#f2dec0',
    )
  stroke(0.12, 0.217, 0.256, 1.305)
  stroke(0, 1.522, 1.038, 0.211)
  stroke(0.822, 1.304, 0.216, 0.218)
  stroke(0.376, 0.814, 0.327, 0.193)
  stroke(0.703, 0.742, 0.135, 0.337)
  stroke(0.012, 0, 0.483, 0.217)
}

const iron = '#46362c', brass = '#ad7b45'

// Estimated dimensions. Two rings of iron arms around a suspended stem.
export function flemingLights({ box, drum, oval, h, w, d }) {
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 4; i++) {
      const x = w * ((i + 0.5) / 2 - 1),
        z = d * (((j + 0.5) * 2) / 7 - 1)
      drum(x, h - 0.117, z, 0.208, 0.024, 0.208, brass, 'metal')
      drum(x, h - 0.133, z, 0.14, 0.014, 0.14, '#fff4ce', 'light')
    }
  for (const z of [-6, 0, 6]) houseLamp({ box, drum, oval }, h, z)
}

export function houseLamp({ box, drum, oval }, h, z, drop = 0) {
  drum(0, (h + 3.515 - drop) / 2, z, 0.041, h - 3.515 + drop, 0.041, iron, 'metal')
  oval(0, 3.555 - drop, z, 0.231, 0.26, 0.231, brass, 'metal')
  for (const [y, r, n] of [
    [3.72 - drop, 0.74, 8],
    [4.11 - drop, 0.405, 4],
  ]) {
    drum(0, y - 0.026, z, 0.192, 0.156, 0.192, iron, 'metal')
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * pi * 2) / n,
        x = Math.sin(t),
        v = Math.cos(t)
      // A shallow elbow turns up into the cup.
      box(
        x * r * 0.32,
        y - 0.083,
        z + v * r * 0.32,
        0.039,
        0.038,
        Math.hypot(0.64 * r, 0.164),
        iron,
        'metal',
        t,
        Math.atan2(0.164, 0.64 * r),
      )
      box(
        x * r * 0.82,
        y - 0.071,
        z + v * r * 0.82,
        0.039,
        0.038,
        Math.hypot(0.36 * r, 0.186),
        iron,
        'metal',
        t,
        -Math.atan2(0.186, 0.36 * r),
      )
      drum(x * r, y + 0.047, z + v * r, 0.091, 0.08, 0.091, brass, 'metal')
      oval(x * r, y + 0.17, z + v * r, 0.104, 0.18, 0.104, '#ffefbd', 'light')
    }
  }
}
