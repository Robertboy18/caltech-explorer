import { avery } from '../avery/avery'
import { sharedEntry } from './sharedEntry'
import * as T from 'three'
import { facade } from '../kit/campus'
const { PI } = Math
const iron = '#333834',
  ivory = '#f1e7d3'
// The Fleming and Ricketts inscriptions use the shared entrance lettering sheet.
export function residences(b, ground, sign) {
  sharedEntry(b,ground,sign)
  for (const [house, x, z] of [['Dabney', 188, 173.18], ['Blacker', 244, 173.38]]) {
    const y = ground(x, z), f = facade(b, x, y, z, 0)
    f.box(0, 1.88, 0.19, 3.79, 4.51, 0.86, ivory)
    f.box(0, 0.003, 0.73, 3.6, 0.18, 1.76, '#cbbba6')
    f.box(0, 1.47, 0.29, 2.27, 3.68, 0.67, '#543828')
    for (const s of [-1, 1]) {
      f.box(
        s * 0.51,
        1.51,
        0.672,
        0.982,
        3.14,
        0.06,
        '#633622',
      )
      f.box(s * 0.12, 1.25, 0.78, 0.052, 0.49, 0.09, '#e3b87b')
      for (let j = 0; j < 3; j++) {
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
    f.box(0, 4.68, 0.39, 1.36, 0.82, 0.31, '#dfd0b4')
    f.box(0, 5.15, 0.45, 1.68, 0.17, 0.38, ivory)
    for (let j = -3; j <= 3; j++)
      f.box(j * 0.157, 4.69, 0.56, 0.061, 0.57, 0.099, '#b5a183')
    // Distinct exterior details from the Caltech campus photo entries.
    if (house === 'Dabney') {
      // Framed stucco entry with carved surround and terracotta crest.
      const top = 6.25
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
  sign(266,-32.5,1.93,1.45,'BRAUN HOUSE',0,null,iron,.16)
  sign(296.91,-36.72,1.93,1.45,'MARKS HOUSE',0,null,iron,.16)
  avery(b,ground,sign)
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
            if (i === 4 || i === 5) continue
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
