import { stairwell } from './hameetmanStair'
import { marketHanging } from './marketHanging'
import { painted } from '../../interiors/roomKit'
import { marketDoor, patioGlass } from './marketDoor'

const dark = '#242427',
  ash = '#42434a',
  silver = '#a6a8a5',
  white = '#f5f2eb'
const half = Math.PI / 2
export const orderDesk = {x: 3.15, z: -3.33, width: 2.64, depth: 0.74, top: 1.051, thickness: .094}

// The July 2024 customer photograph shows belts, small grey ottomans
// and a loose gallery hanging. Paintings and changing signs are illustrative.
export function serviceLine({ box, rounded, drum, solid, contact, panel, seats, random }, menu) {
  const placard = painted(1024, 680, menu)
  for (const x of [2.65, 4.36]) {
    for (let i = 0; i < 5; i++) {
      const z = -4.956 - i * 1.227
      drum(x, 0.018, z, 0.349, 0.036, 0.349, silver, 'metal')
      drum(x, 0.485, z, 0.061, 0.955, 0.061, silver, 'metal')
      drum(x, 0.917, z, 0.076, 0.09, 0.076, dark)
      contact(x, z, 0.3, 0.3)
    }
    box(x, 0.92, -7.41, 0.018, 0.064, 4.925, '#ca142a')
    solid(x, -7.41, 0.135, 5.02, false)
  }
  // A flatter lectern faces into the queue by the register. The one at the
  // gallery end faces out to the other lane. Both plates clear the red belt.
  for (const [x, z, yaw, pitch] of [
    [4.49, -10.38, Math.PI - 0.22, -0.39],
    [4.145, -5.47, Math.PI + 0.36, -0.72],
  ]) {
    const y = 1.174, depth = 0.033, face = depth / 2 + 0.002
    const post = y - 0.016
    drum(x, post / 2, z, 0.046, post, 0.046, silver, 'metal')
    drum(x, 0.021, z, 0.354, 0.042, 0.354, silver, 'metal')
    box(x, y, z, 0.585, 0.373, depth, silver, 'metal', yaw, pitch)
    // Offset along the local normal to keep the sheet flush at either tilt.
    panel(
      x + face * Math.sin(yaw) * Math.cos(pitch),
      y - face * Math.sin(pitch),
      z + face * Math.cos(yaw) * Math.cos(pitch),
      0.536, 0.327, placard, yaw, pitch,
    )
    solid(x, z, 0.4, 0.25)
  }
  for (let j = 0; j < 8; j++) {
    const z = -5.024 - j * 0.71
    solid(2.2, z, 0.632, 0.678)
    // The July view shows single wraparound cushions on four short legs.
    rounded(2.2, 0.289, z, 0.624, 0.34, 0.644, '#b1b3b7', 'upholstery')
    for (const i of [-1, 1])
      for (const k of [-1, 1])
        drum(2.2 + i * 0.257, 0.0595, z + k * 0.267, 0.04, 0.119, 0.04, silver, 'metal')
    seats.push({ x: 2.03, z, y: 1.175, yaw: -half })
  }
  // Exit from the line opens towards the register. Leave a continuous
  // crossing between the island and the queue for people using the store.
  for (const [x, z] of [
    [3.51, -6.3],
    [3.51, -8.9],
    [5.11, -8.9],
  ]) {
    drum(x, 0.005, z, 0.31, 0.009, 0.31, '#994535')
    drum(x, 0.0105, z, 0.266, 0.004, 0.266, '#d6bca2')
    for (const s of [-1, 1]) box(x + s * 0.036, 0.013, z, 0.045, 0.004, 0.116, dark)
  }
  const walnut = '#633b23'
  const {x, z, width, depth, top} = orderDesk
  solid(x, z, width, depth)
  box(x, top - orderDesk.thickness / 2, z, width, orderDesk.thickness, depth, walnut, 'wood')
  box(3.15, 0.77, -3.665, 2.61, 0.39, 0.06, walnut, 'wood')
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(3.15 + s * 1.204, 0.505, -3.33 + t * 0.253, 0.09, 1, 0.09, ash, 'metal')
      drum(3.15 + s * 1.204, 0.058, -3.33 + t * 0.253, 0.1, 0.105, 0.1, dark, 'matte', 0, half)
    }
  box(3.15, 0.18, -3.33, 2.49, 0.045, 0.55, ash)
  // Drinks cooler facing down the queue.
  solid(4.895, -3.452, 0.72, 0.676)
  box(4.895, 0.94, -3.452, 0.72, 1.88, 0.676, ash)
  box(4.895, 1.016, -3.8, 0.636, 1.43, 0.048, '#23282a')
  for (let j = 0; j < 5; j++) {
    const y = 0.41 + j * 0.265
    box(4.895, y, -3.861, 0.625, 0.023, 0.086, silver)
    for (let i = 0; i < 6; i++) {
      const x = 4.65 + i * 0.098
      drum(x, y + 0.113, -3.87, 0.077, 0.181, 0.077, ['#701712', '#444c27', '#a46213'][j % 3])
      drum(x, y + 0.124, -3.87, 0.08, 0.06, 0.08, j % 2 ? white : '#bb2121')
      drum(x, y + 0.216, -3.87, 0.05, 0.03, 0.05, ash)
    }
  }
  // Carry the frame forward around the recessed shelf ends. Keep the
  // cooler door and gasket clear of the shelf fronts.
  for (const s of [-1, 1]) {
    box(4.895 + s * 0.338, 1.012, -3.86, 0.043, 1.474, 0.158, ash, 'metal')
    box(4.895 + s * 0.313, 1.012, -3.928, 0.015, 1.45, 0.022, dark)
    box(4.895, 1.012 + s * 0.726, -3.86, 0.64, 0.03, 0.159, ash, 'metal')
    box(4.622, 1.012 + s * 0.196, -3.961, 0.024, 0.024, 0.071, silver, 'metal')
  }
  box(4.622, 1.012, -3.994, 0.024, 0.417, 0.025, silver, 'metal')
  box(4.895, 1.012, -3.924, 0.636, 1.43, 0.016, '#95dbde', 'glass')
  box(4.895, 1.587, -3.94, 0.63, 0.18, 0.022, '#295853')
  box(4.895, 1.587, -3.954, 0.283, 0.036, 0.014, '#c1e2d0', 'light')
  // Past the last print, the queue video shows a dark landscape display
  // over the pumps. Only the outline and mounting side are clear.
  box(5.785, 2.42, -4.79, 0.08, 0.23, 0.285, ash, 'metal')
  box(5.723, 2.42, -4.79, 0.068, 0.612, 1.088, '#121417')
  box(5.685, 2.42, -4.79, 0.013, 0.573, 1.048, '#14202a')
  box(5.676, 2.42, -4.79, 0.009, 0.573, 1.048, '#7697a4', 'glass')
  box(5.696, 2.111, -4.79, 0.043, 0.018, 0.124, '#111115')
  box(5.673, 2.112, -4.75, 0.004, 0.006, 0.013, '#b86642', 'light')

  // Picture rails, suspended LED track and framed works at different heights.
  box(5.77, 3.39, -9.943, 0.074, 0.073, 7.61, '#e4e0db')
  box(4.78, 3.339, -9.446, 0.058, 0.06, 8.24, '#3b3d43', 'metal')
  for (const z of [-5.58, -9.446, -13.32])
    box(4.78, 3.51, z, 0.023, 0.285, 0.023, ash, 'metal')
  for (let j = 0; j < 8; j++) {
    const z = -5.54 - j * 1.115
    drum(4.84, 3.214, z, 0.107, 0.228, 0.107, '#44464c', 'matte', 0, 0, 0.568)
    drum(4.903, 3.116, z, 0.102, 0.012, 0.102, '#fff9ea', 'light', 0, 0, 0.568)
  }
  marketHanging(box, panel, random)
}

// March 2026 Caltech Magazine, an asymmetric bank of dark open cubbies
// against a column between the café and store. Book colors are illustrative.
export const books = { x: 2.38, z: -15.55 }
function exchange({ box, panel, solid, random }) {
  const { x, z } = books
  const ink = '#242228'
  solid(x, z, 1.191, 0.37)
  solid(x - 0.785, z, 0.335, 0.374)
  box(x - 0.785, 2.108, z, 0.335, 4.216, 0.374, '#5c6061')
  const colors = [
    '#c54032',
    '#ebc84c',
    '#1b7669',
    '#254c81',
    '#cfb89e',
    '#282328',
    '#773634',
    '#f4f1e1',
  ]
  for (let i = 0; i < 3; i++) {
    const cx = x + (i - 1) * 0.388,
      rows = 4 - i
    for (const s of [-1, 1])
      box(cx + s * 0.189, rows * 0.181 + 0.041, z, 0.017, rows * 0.362, 0.343, ink)
    for (let j = 0; j <= rows; j++) {
      const y = 0.045 + j * 0.359
      box(cx, y, z, 0.393, 0.022, 0.343, ink)
      if (j === rows) break
      box(cx, y + 0.181, z - 0.162, 0.369, 0.345, 0.018, ink)
      let left = cx - 0.17
      while (left < cx + 0.135) {
        const a = 0.019 + random() * 0.029,
          b = 0.198 + random() * 0.121
        const color = colors[Math.floor(random() * colors.length)]
        box(left + a / 2, y + 0.011 + b / 2, z + 0.046, a, b, 0.213, color)
        box(left + a / 2, y + b * 0.73, z + 0.156, a * 0.78, 0.018, 0.008, white)
        left += a + 0.003
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    box(
      x,
      1.29 + j * 0.057,
      z + 0.02 - j * 0.075,
      0.265,
      0.338,
      0.027,
      colors[1 + j * 2],
      'matte',
      0,
      -0.28,
    )
    box(x, 1.379 + j * 0.057, z + 0.015 - j * 0.075, 0.213, 0.043, 0.006, ash, 'matte', 0, -0.28)
  }
  const notice = painted(380, 488, (c, w, h) => {
    c.fillStyle = '#fff8e7'
    c.fillRect(0, 0, w, h)
    c.fillStyle = ink
    c.font = 'bold 53px sans-serif'
    c.fillText('MOSHAAL', 19, 72)
    c.font = 'italic 22px serif'
    c.fillText('Caltech book exchange', 22, 110)
    c.fillStyle = '#d65b25'
    c.fillRect(19, 129, 338, 5)
    for (const [j, line] of ['Take a book', 'Leave a book', 'Share a story'].entries()) {
      c.fillStyle = '#412d21'
      c.font = '24px sans-serif'
      c.fillText(line, 45, 198 + j * 99)
      c.fillStyle = '#dc6029'
      c.fillRect(22, 181 + j * 99, 9, 17)
      c.fillStyle = '#bdb4a9'
      for (let k = 0; k < 3; k++) c.fillRect(45, 211 + 10 * k + j * 99, 244 - k * 26, 4)
    }
  })
  box(x + 0.395, 0.963, z + 0.015, 0.316, 0.405, 0.018, silver, 'metal', 0, -0.28)
  panel(x + 0.395, 0.964, z + 0.026, 0.305, 0.395, notice, 0, -0.28)
}

export function storeLobby(kit) {
  const { box, drum, solid, panel, seats, random } = kit
  exchange(kit)
  // The ground-floor drawing puts the stair on the west side of the
  // approach to the store. Keep access to the upper flight out of scope.
  const bay = kit.fixture(7.94, -18.54, -half)
  const west = stairwell(bay, 0)
  box(9.21, 2.1, -13.97, 6.9, 4.2, .171, white)
  box(10.63, 3.95, -21.939, 3.83, 7.9, .16, white)
  // Tie the head of the upper flight back to the gallery and shop wall.
  box(10.66, 4.113, -21.268, 3.75, .174, 1.184, ash)
  for (const x of [8.88, 10.51, 11.91, 12.36])
    box(x, 4.674, -20.705, .043, .95, .043, dark, 'metal')
  for (const [x, length] of [[9.695, 1.63], [12.135, .45]]) {
    box(x, 5.15, -20.705, length, .058, .065, dark, 'metal')
    for (let j = 1; j <= 8; j++)
      box(x, 4.2 + j * .106, -20.705, length, .011, .011, silver, 'metal')
  }
  for (const x of [10.51, 11.91]) {
    box(x, 5.15, -20.171, .064, .058, 1.108, dark, 'metal')
    // The upper handrails finish above the top step.
    box(x, 5.061, -19.64, .062, .186, .064, dark, 'metal')
    for (let j = 1; j <= 8; j++)
      box(x, 4.2 + j * .106, -20.171, .011, .011, 1.071, silver, 'metal')
  }
  box(12.6, 3.95, -17.98, .12, 7.9, 8.01, white)
  // The glass and the return sit in a double-height opening. Wrap
  // the other three sides up to the high roof, outside the walking area.
  box(10.62, 3.95, -14.135, 3.96, 7.9, .19, white)
  box(8.69, 6.055, -18, .17, 3.75, 7.88, white)
  box(10.62, 7.95, -18, 4.045, .19, 7.89, ash)
  box(8.726, 4.156, -17.94, .183, .309, 7.81, dark)
  box(12.16, -.053, -17.98, .89, .094, 8.01, '#aeaaa3')
  box(8.73, .077, -14.084, 5.95, .15, .074, dark)
  solid(9.68, -17.69, 1.77, 6.95)
  // Steel stanchions beneath the low end keep the aisle edge visible.
  box(8.87, .462, -16.37, .045, .045, 4.17, dark, 'metal')
  for (const z of [-14.31, -18.43]) box(8.87, .228, z, .045, .456, .045, dark, 'metal')
  for (let j = 0; j < 3; j++) {
    const z = -15.53 - j * 2.202
    box(6.934, 3.91, z, 3.438, 0.36, 0.18, ash)
    box(7.21, 3.31, z, 2.16, 0.093, 0.108, silver)
    box(7.21, 3.254, z, 2.136, 0.022, 0.109, '#fff5df', 'light')
  }
  // North glass wall of the gift store. Only the shallow visible display
  // behind the glazing is drawn here. The shop loads at the double doors.
  box(5.42, 1.95, -25.05, 6.88, 4.21, 0.162, '#66676a')
  box(5.42, 3.923, -23.43, 6.88, 0.198, 3.29, white)
  box(5.42, -0.05, -23.43, 6.88, 0.098, 3.29, '#766f63')
  box(8.89, 2.069, -23.4, 0.184, 4.14, 3.31, white)
  box(5.43, 1.94, -21.906, 6.9, 3.94, 0.02, '#a0c1cc', 'glass')
  for (let i = 0; i <= 6; i++) box(1.98 + i * 1.155, 2.05, -21.923, 0.061, 4.11, 0.11, dark)
  for (const y of [0.147, 2.68, 3.971]) box(5.43, y, -21.911, 6.9, 0.066, 0.087, ash)
  for (const s of [-1, 1]) {
    box(5.45 + s * 0.144, 1.167, -21.825, 0.034, 0.572, 0.058, silver, 'metal')
    const x = 5.45 + s * 2.359
    for (let j = 0; j < 3; j++) {
      box(x, 0.36 + 0.539 * j, -23.901, 1.834, 0.069, 0.586, '#b89971')
      for (let k = 0; k < 6; k++) {
        const tone = ['#e77820', '#26495f', '#ece8db', '#6c767d'][Math.floor(4 * random())]
        box(x - 0.726 + k * 0.287, 0.547 + 0.539 * j, -23.787, 0.234, 0.324, 0.254, tone)
      }
    }
  }
  panel(
    5.43,
    2.236,
    -21.836,
    2.754,
    0.521,
    painted(1024, 194, (c) => {
      c.fillStyle = '#dd681c'
      c.font = 'bold 134px sans-serif'
      c.fillText('Caltech', 23, 148)
      c.fillStyle = '#e9e9e4'
      c.fillText('Store', 542, 148)
    }),
  )
  // Round study tables, with a continuous path between the queue and glass.
  for (const [x, z] of [
    [5.366, -15.679],
    [7.104, -18.99],
    [4.16, -19.424],
  ]) {
    solid(x, z, 1.121, 1.121)
    drum(x, 0.749, z, 1.125, 0.054, 1.125, '#e7dfd3')
    drum(x, 0.369, z, 0.071, 0.738, 0.071, ash)
    drum(x, 0.046, z, 0.532, 0.05, 0.532, silver, 'metal')
    for (let n = 0; n < 4; n++) {
      const yaw = half * n,
        dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      const cx = x + dx * 0.739,
        cz = z + dz * 0.739
      solid(cx, cz, 0.459, 0.46)
      box(cx, 0.459, cz, 0.461, 0.062, 0.452, '#bd8b55', 'wood', yaw)
      box(x + dx * 0.968, 0.666, z + dz * 0.968, 0.448, 0.428, 0.04, '#b98752', 'wood', yaw)
      for (const off of [-1, 1])
        box(
          cx + off * 0.173 * dz,
          0.223,
          cz - off * 0.173 * dx,
          0.038,
          0.43,
          0.34,
          ash,
          'metal',
          yaw,
        )
      seats.push({ x: cx, z: cz, y: 1.19, yaw: -yaw })
    }
  }
  // Interior pulls. Both the street and the room's low-cost patio use
  // the same exterior frame and decals, drawn once behind this model.
  const patioZ = marketDoor.originZ - patioGlass.z
  const wall = marketDoor.x - patioGlass.x
  for (const s of [-1, 1]) {
    const z = patioZ + s * patioGlass.pull
    box(wall + .201, 1.126, z, .036, .432, .036, silver, 'metal')
    for (const y of [.927, 1.325]) box(wall + .104, y, z, .206, .035, .035, silver, 'metal')
  }
  box(9.741, 2.1, -21.99, 1.952, 4.2, 0.195, white)
  // Close the glazed corner to the right of the patio leaves. The glass
  // lines up with the end of the walkable floor at z = -21.59.
  box(-0.67, 1.94, -21.906, 5.27, 3.94, 0.02, '#a0c1cc', 'glass')
  for (const x of [-3.313, -1.99, -0.66, 0.656]) box(x, 2.05, -21.923, 0.061, 4.11, 0.11, dark)
  for (const y of [0.147, 3.19, 3.971]) box(-0.67, y, -21.911, 5.27, 0.066, 0.087, ash)
  box(1.97, 1.947, -23.46, 0.026, 3.91, 3.192, '#9ebac5', 'glass')
  for (const z of [-22.017, -23.59, -25.043]) box(1.97, 1.968, z, 0.072, 3.946, 0.067, ash)
  for (let j = 0; j < 2; j++) {
    box(5.522, 3.613, -22.52 - 0.988 * j, 4.95, 0.047, 0.149, '#fff5e3', 'light')
  }
  return day => west.material.color.setScalar(.095 + .905 * day)
}
