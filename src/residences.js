import * as T from 'three'
import { facade } from './campus'
const { PI } = Math
const iron = '#333834',
  ivory = '#f1e7d3'
const entrances = [
  ['FLEMING HOUSE', 177, 104.88, PI, '#913720'],
  ['DABNEY HOUSE', 188, 173.18, 0, '#935932'],
  ['BLACKER HOUSE', 244, 173.38, 0, '#473b34'],
  ['RICKETTS HOUSE', 246, 105.55, PI, '#4c3731'],
  ['PAGE HOUSE', 187.6, 83.64, 0, '#234f76'],
  ['LLOYD HOUSE', 228, 83.96, 0, '#664925'],
  ['VENERABLE HOUSE', 273.46, 44, PI / 2, '#5d4036'],
  ['AVERY HOUSE', 175, -273.14, 0, '#385741'],
  ['BECHTEL RESIDENCE', 74, -281.7, -0.146, '#46433e'],
  ['BRAUN HOUSE', 268, -32.64, 0, iron],
  ['MARKS HOUSE', 310, -32.6, 0, iron],
  ['CATALINA NORTH', -340.7, -276.88, 0, '#224d43'],
  ['CATALINA CENTRAL', -337, -229.34, PI, '#224d43'],
  ['CATALINA SOUTH', -337.8, -91.94, 0, '#224d43'],
]
export function residences(b, ground, sign) {
  for (const [i, [name, x, z, a, color]] of entrances.entries()) {
    if (name === 'BECHTEL RESIDENCE') {
      sign(74, -279.57, 4.61, 8.35, name, -0.138, '#313131', '#f5e8cf', 0.65)
      continue
    }
    const y = ground(x, z),
      f = facade(b, x, y, z, a)
    const old = i < 4
    f.box(
      0,
      1.88,
      0.19,
      old ? 3.79 : 3.1,
      4.51,
      0.86,
      i >= 11 ? '#79533b' : ivory,
    )
    f.box(0, 0.003, 0.73, 3.6, 0.18, 1.76, '#cbbba6')
    // Portal trim for the older houses, overhanging lintels on the newer ones.
    f.box(0, 1.47, 0.29, 2.27, 3.68, 0.67, '#543828')
    for (const s of [-1, 1]) {
      f.box(
        s * 0.51,
        1.51,
        0.672,
        0.982,
        3.14,
        0.06,
        i >= 8 ? '#415c6b' : '#633622',
      )
      f.box(s * 0.12, 1.25, 0.78, 0.052, 0.49, 0.09, '#e3b87b')
      for (let j = 0; j < (old ? 3 : 1); j++) {
        f.box(
          s * (1.13 + j * 0.16),
          1.66,
          0.61 - j * 0.06,
          0.17,
          3.8 + j * 0.32,
          0.28,
          j === 1 ? '#c2aa86' : ivory,
        )
        f.box(
          0,
          3.46 + j * 0.17,
          0.61 - j * 0.06,
          2.36 + j * 0.34,
          0.18,
          0.33,
          j === 1 ? '#c2aa86' : ivory,
        )
      }
    }
    if (old) {
      f.box(0, 4.68, 0.39, 1.36, 0.82, 0.31, '#dfd0b4')
      f.box(0, 5.15, 0.45, 1.68, 0.17, 0.38, ivory)
      for (let j = -3; j <= 3; j++)
        f.box(j * 0.157, 4.69, 0.56, 0.061, 0.57, 0.099, '#b5a183')
    } else f.box(0, 3.56, 0.91, 4.85, 0.17, 1.98, color)
    // Distinct exterior details from the Caltech campus photo entries.
    if (i === 1 || i === 0) {
      // Framed stucco entry with carved surround and terracotta crest.
      const top = i === 1 ? 6.25 : 5.38
      for (let j = 0; j < 3; j++)
        f.box(
          0,
          4.97 + j * 0.23,
          0.61,
          2.1 - 0.46 * j,
          0.24,
          0.21,
          j === 1 ? '#c3a685' : ivory,
        )
      for (let s of [-1, 1]) {
        f.box(s * 1.79, 1.97, 0.71, 0.135, 4.27, 0.14, '#c5ad8b')
        f.box(s * 1.99, 2.67, 0.68, 0.29, 0.53, 0.38, iron)
        f.box(s * 1.99, 2.66, 0.87, 0.19, 0.35, 0.07, '#ffdda0')
      }
      if (i === 1) {
        f.box(0, 4.86, 0.42, 3.7, 1.75, 0.23, ivory)
        for (let j = 0; j < 16; j++) {
          const arc = (k, r) =>
            f.pt(
              r * Math.cos((PI * k) / 16),
              top - 0.85 + 0.65 * r * Math.sin((PI * k) / 16),
              0.75,
            )
          b.quad(
            arc(j, 1.28),
            arc(j + 1, 1.28),
            arc(j + 1, 1.47),
            arc(j, 1.47),
            '#bea481',
          )
        }
        f.box(0, 5.66, 0.73, 0.42, 0.69, 0.23, '#b99670')
        f.box(0, 5.7, 0.76, 0.87, 0.18, 0.24, '#c4a57a')
      }
    }
    if (i === 2) {
      for (let k of [-9.5, -5.85, -2.25, 2.2, 5.88, 9.53]) {
        f.box(k, 4.29, 0.38, 2.31, 0.18, 0.96, '#e3d1b5')
        f.box(k, 5.15, 0.85, 2.24, 0.054, 0.05, iron)
        for (let j = -5; j <= 5; j++)
          f.box(k + j * 0.218, 4.72, 0.849, 0.033, 0.87, 0.035, iron)
        for (let s of [-1, 1])
          f.box(k + s * 1.09, 5.15, 0.438, 0.053, 0.054, 0.83, iron)
      }
    }
    if (i === 3) {
      // A low arcade runs into the hall from the Ricketts entrance.
      f.box(9.2, 3.48, 0.91, 13.6, 0.22, 2.45, '#725537')
      f.box(9.2, 3.71, 0.97, 13.81, 0.26, 2.64, '#ad6347')
      for (let j = 0; j < 5; j++)
        for (const s of [-0.21, 0.21]) {
          const u = 2.81 + 3.16 * j + s
          f.box(u, 1.56, 1.83, 0.23, 3.93, 0.23, '#e4d1b1')
          f.box(u, 3.21, 1.83, 0.37, 0.26, 0.36, '#bea884')
        }
    }
    if (i === 4 || i === 5 || i === 6) {
      if (i === 5) {
        for (let k = 0; k < 13; k++) {
          const u = -12 + k * 0.41
          f.box(u, 1.81, 0.61, 0.19, 4.06, 0.23, '#664630')
          for (let j = 0; j < 9; j++)
            b.cyl(...f.pt(u, 0.21 + j * 0.39, 0.86), 0.118, 0.14, '#b38c61')
        }
      }
      if (i === 4)
        for (const s of [-1, 1]) {
          f.box(s * 3.26, 1.68, 0.41, 1.56, 3.52, 0.82, '#baaa8d')
          f.box(s * 3.26, 1.64, 0.85, 1.14, 2.94, 0.065, '#3c5b64')
        }
      if (i === 6)
        for (let k = 0; k < 9; k++)
          f.box(-2.43 - k * 0.52, 3.94, 0.34, 0.11, 7.63, 0.48, '#805940')
      for (let k of [-4.72, 4.72]) {
        f.box(k, 0.19, 1.03, 2.11, 0.56, 1.12, '#c6af8d')
        f.box(k, 0.66, 1.03, 1.92, 0.46, 0.91, '#496336')
      }
    }
    const [X, , Z] = f.pt(0, 0, old ? 0.91 : 1.91)
    sign(X, Z, 3.33 + y - ground(X, Z), 4.3, name, a, color, ivory, 0.48)
  }
  for (const [x, z] of [
    [-336, -271],
    [-342, -234],
    [-333, -88],
  ]) {
    const Y = ground(x, z)
    // A recreation-room patio with a brick plinth, railing and timber seating.
    const green = '#19645a',
      brick = '#9e5942'
    const s = z === -234 ? -1 : 1
    const v = z + s * 1.54
    b.box(x, Y - 0.067, z, 4.52, 0.246, 3.53, '#b69b7a')
    b.box(x, Y + 0.17, v, 4.42, 0.36, 0.283, brick)
    for (let i = 0; i < 3; i++)
      b.box(x, Y + 0.08 + i * 0.119, v, 4.48, 0.016, 0.292, '#c09880')
    for (let i = -12; i <= 12; i++)
      b.box(x + i * 0.18, Y + 0.752, v, 0.037, 0.89, 0.048, iron)
    b.box(x, Y + 1.2, v, 4.5, 0.065, 0.087, iron)
    b.cyl(x, Y + 1.4, z, 0.036, 2.7, iron)
    for (let i = 0; i < 12; i++) {
      const edge = (k) => [
        x + Math.cos((k * PI) / 6) * 1.86,
        Y + 2.22,
        z + Math.sin((k * PI) / 6) * 1.86,
      ]
      const c = [x, Y + 2.87, z]
      b.quad(edge(i), edge(i + 1), c, c, i % 2 ? green : '#226f66')
    }
    const a = x + (x === -333 ? -2.12 : 2.12)
    b.cyl(a, Y + 1.83, v, 0.061, 3.81, iron)
    b.shape(
      new T.CylinderGeometry(0.247, 0.074, 0.293, 12),
      a,
      Y + 3.72,
      v,
      1,
      1,
      1,
      '#efe6cb',
    )
    b.cyl(a, Y + 3.95, v, 0.257, 0.23, iron)
    b.cyl(a, Y + 4.08, v, 0.23, 0.052, iron)

    b.cyl(x, Y + 0.76, z, 0.72, 0.076, '#94633c')
    b.cyl(x, Y + 0.38, z, 0.081, 0.78, iron)
    for (let d of [-1, 1]) {
      b.box(x, Y + 0.44, z + d * 1.04, 1.58, 0.1, 0.37, '#9e7446')
      for (let u of [-0.47, 0.47])
        b.box(x + u, Y + 0.22, z + d * 1.04, 0.11, 0.49, 0.29, iron)
    }
  }
  // Avery's corner tower and open porch.
  const y = ground(198, -273)
  b.box(198, y + 7.08, -275.3, 6.54, 8.3, 6.91, ivory)
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      b.box(
        198 + 2.91 * s,
        y + 1.94,
        -275.3 + 3.1 * t,
        0.79,
        5.2,
        0.79,
        '#ceb591',
      )
  for (let k = 0; k < 4; k++) {
    const f = facade(b, 198, y, -275.3, (PI * k) / 2)
    f.box(0, 9.33, 3.52, 3.2, 2.19, 0.13, '#303c3e')
    for (let j = -2; j <= 2; j++)
      f.box(j * 0.58, 9.33, 3.61, 0.095, 2.2, 0.12, '#5a4e3d')
  }
  b.shape(
    new T.ConeGeometry(5.52, 1.82, 4),
    198,
    y + 12.15,
    -275.3,
    1,
    1,
    1,
    '#a9583f',
    PI / 4,
  )
  // Raised growing beds and pergola at the two community gardens.
  const leaves = new T.IcosahedronGeometry(1)
  for (const [x, z] of [
    [187, -376],
    [-275, -150],
  ]) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const X = x + i * 5,
          Z = z + j * 3.24,
          Y = ground(X, Z)
        b.box(X, Y + 0.094, Z, 4.1, 0.4, 1.68, '#ad7e51')
        b.box(X, Y + 0.316, Z, 3.88, 0.084, 1.53, '#614337')
        for (let k = -3; k <= 3; k++)
          for (const s of [-1, 1]) {
            b.shape(
              leaves,
              X + k * 0.51,
              Y + 0.48,
              Z + s * 0.37,
              0.28,
              0.26 + 0.13 * Math.sin(k + i),
              0.29,
              (i + j + k) % 2 ? '#597231' : '#82964f',
              k,
            )
            if (i === 0)
              b.shape(
                leaves,
                X + k * 0.51,
                Y + 0.74,
                Z + s * 0.36,
                0.11,
                0.082,
                0.11,
                s < 0 ? '#ffa01f' : '#e7837c',
              )
          }
      }
    const Y = ground(x + 8, z)
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        b.box(
          x + 8 + 1.38 * i,
          Y + 1.32,
          z + j * 2,
          0.15,
          2.85,
          0.15,
          '#7c5738',
        )
    for (let i = -5; i <= 5; i++)
      b.box(x + 8 + i * 0.34, Y + 2.83, z, 0.137, 0.15, 4.75, '#906442')
  }
}
