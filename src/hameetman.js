import { facade } from './campus'
const snow = '#f7f6f1',
  graphite = '#363632',
  joint = '#dedbd2',
  glass = '#384a53'
const { PI } = Math
// Hameetman wraps the café terrace on its west and south sides. The upper
// floor carries over an open passage to the lawn along Olive Walk.
export function hameetman(b, o) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  const wall = (x, z, a, w, rows = 5) => {
    const f = facade(b, x, y, z, a)
    for (let j = 0; j < rows; j++) {
      f.box(0, 4.12 + j * 1.23, 0.03, w, 0.026, 0.045, joint)
      for (let k = 3.28 + (j % 2) * 1.64; k < w; k += 3.28)
        f.box(k - w / 2, 4.735 + j * 1.23, 0.03, 0.024, 1.23, 0.045, joint)
    }
    f.box(0, 4.04, 0, w, 0.105, 0.18, graphite)
    return f
  }
  function window({ box, pt }, u, v, w, h, columns, r = 0.15) {
    box(u, v, r, w, h, 0.26, graphite)
    const W = (w - 0.18) / columns
    for (let i = 0; i < columns; i++) {
      const x = u - (w - 0.18) / 2 + W * i + 0.025,
        z = r + 0.14
      b.quad(
        pt(x, v - h / 2 + 0.086, z),
        pt(x + W - 0.05, v - h / 2 + 0.086, z),
        pt(x + W - 0.05, v + h / 2 - 0.086, z),
        pt(x, v + h / 2 - 0.086, z),
        ['#466875', '#4e7783', glass, '#28424b'][(i + columns) % 4],
        0.6,
      )
    }
    box(u, v + h / 2, r + 0.022, w + 0.11, 0.086, 0.45, graphite)
  }
  function storefront(f, w) {
    window(f, 0, 1.97, w, 4.16, Math.round(w / 1.44), 0.04)
    f.box(0, 3.21, 0.206, w, 0.058, 0.085, graphite)
    f.box(0, 0.18, 0.202, w, 0.24, 0.069, '#777670')
  }
  // Opaque upper cladding on the L, recessed storefront below.
  // Two distinct roof planes in the LA survey, including the PV racks.
  for (const [x, z, w, d, top] of [
    [124.63, 39.275, 17.87, 27.45, 9.04],
    [132.4, 60.44, 33.4, 14.88, 10.69],
  ]) {
    box(x, (top+4.05)/2, z, w, top-4.05, d, snow)
    box(x, top+.03, z, w - 0.38, 0.08, d - 0.38, '#adaca5')
    const cols = Math.floor((w - 2) / 1.2),
      rows = Math.floor((d - 2) / 2)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        box(
          x + 1.2 * (i - (cols - 1) / 2),
          top+.23,
          z + 2 * (j - (rows - 1) / 2),
          1.147,
          0.11,
          1.94,
          '#364955',
          0,
          0,
          -0.061,
        )
      }
  }
  box(124.59, 1.55, 46.71, 17.78, 5, 42.28, '#575552')
  box(146.91, 1.55, 60.43, 4.38, 5, 14.86, '#686765')
  for (const [x, z, w, d] of [
    [117.81, 27.13, 8.25, 3.16],
    [114.8, 49.36, 1.99, 8.86],
  ]) {
    box(x, 4, z, w, 10, d, '#eeece7')
    box(x, 9, z, w + 0.08, 0.12, d + 0.09, '#bcb9ae')
  }
  const east = wall(133.57, 39.275, PI / 2, 27.45, 4)
  storefront(east, 27.46)
  for (let u of [-9, 0, 9]) window(east, u, 6.48, 4.42, 2.68, 4)
  const north = wall(127.77, 25.55, PI, 11.63, 4)
  storefront(north, 11.65)
  window(north, -1.65, 6.48, 3.71, 2.68, 3)
  // The red surround projects well past the recessed pair of glass leaves.
  const red = '#ef1823', frame = '#261d21'
  box(130.2, 3.09, 24.61, 3.1, .31, 1.88, red)
  box(130.2, 1.49, 25.18, 2.22, 2.98, .14, frame)
  box(130.2, 2.65, 25.09, 2.09, .46, .06, '#304047')
  box(130.2, .01, 24.42, 2.16, .06, 1.46, '#706c64')
  b.contacts?.box(130.2,25.18,2.22,.14,0,y-.2,y+3)
  for (const s of [-1,1]) {
    const x = 130.2 + s * .54, jamb = 130.2 + s * 1.32
    box(jamb, 1.41, 24.61, .46, 3.07, 1.88, red)
    b.contacts?.box(jamb,24.61,.46,1.88,0,y-.2,y+3.25)
    box(x, 1.26, 25.08, .97, 2.13, .07, '#26383e')
    box(x, 1.03, 25.02, .99, .065, .073, frame)
    box(130.2+s*.12, 1.1, 24.97, .033, .45, .06, '#c2c2bb')
  }
  // Stair to the upper terrace and railing.
  for (let i = 0; i < 22; i++) {
    const h = (i + 1) * 0.192
    b.tread(
      126.37 - i * 0.254,
      y + h * 0.5 - 0.19,
      24.51,
      0.258,
      h + 0.38,
      2.06,
      '#c9c5b8',
    )
    if (!(i % 3))
      box(126.37 - i * 0.254, h + 0.46, 23.43, 0.043, 0.99, 0.05, graphite)
  }
  box(123.68, 3.13, 23.43, 6.92, 0.065, 0.061, graphite, 0, -0.647)
  b.steps?.solids?.box(123.68,23.43,5.58,.06,0,y-.2,y+5.24)
  // Level return to the north-facing upper door.
  b.tread(119.4, y+4.124, 23.78, 3.02, 0.2, 3.55, '#d6d1c6')
  box(119.62, 8.35, 23.3, 4.94, 0.33, 3.54, snow)
  box(117.97, 6.19, 22.32, 0.18, 4.04, 0.18, graphite)
  box(119.4,5.56,25.47,1.72,2.68,.16,graphite)
  // Set the leaf slightly inward toward the south.
  const door=facade(b,119.4,y,25.22,PI+.21)
  door.box(0,5.49,0,1.5,2.53,.09,'#665548')
  door.box(0,5.95,.06,1.18,1.13,.045,glass)
  door.box(.58,5.28,.1,.055,.42,.09,'#d7d2bd')
  for(const s of [-1,1]) box(119.4+s*.83,5.56,25.22,.16,2.68,.58,graphite)
  box(119.4,6.9,25.22,1.82,.16,.58,graphite)
  box(117.96,4.78,23.78,.14,1.14,3.52,snow)
  box(119.55, 4.79, 22.08, 3.34, 1.16, 0.13, snow)
  box(121.15, 4.79, 22.73, 0.12, 1.16, 1.42, snow)
  b.steps?.solids?.box(117.96,23.78,.14,3.52,0,y+4,y+5.36)
  b.steps?.solids?.box(119.55,22.08,3.34,.13,0,y+4,y+5.36)
  b.steps?.solids?.box(121.15,22.73,.12,1.42,0,y+4,y+5.36)
  box(116.19, 4.11, 23.72, 3.89, 0.14, 0.35, '#ccc7b9')
  const south = wall(132.4, 67.88, 0, 33.4)
  for (let k = -3; k <= 3; k++) {
    if (k === 1) window(south, 3.77, 7.58, 1.86, 4.24, 2)
    else
      window(
        south,
        3.73 * k,
        7.53 + (k % 2 ? 0.73 : -0.59),
        0.58,
        1.66,
        1,
        0.06,
      )
  }
  storefront(facade(b, 124.61, y, 67.88, 0), 17.81)
  const patio = wall(141.34, 53, PI, 15.5)
  window(patio, -3.26, 7.23, 1.81, 3.93, 2)
  const end = wall(149.1, 60.45, PI / 2, 14.91)
  for (let u of [-4, 0, 4]) window(end, u, 7.26, 0.94, 2.47, 1)
  const back = wall(115.69, 46.72, -PI / 2, 42.31, 4)
  for (let u of [-13, -7, 9, 15]) window(back, u, 6.48, 2.67, 2.68, 2)
  for (let j = 0; j < 15; j++)
    box(139.12, 4, 53.51 + j * 0.983, 11.29, 0.112, 0.953, '#bc8e60')
}
