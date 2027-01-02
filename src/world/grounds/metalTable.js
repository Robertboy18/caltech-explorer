import { ConeGeometry } from 'three'
import { broadLawn, broadTables } from '../broad/broadCafe'
import { patioTeak, teakFrame, teakTop } from './commons'

const teak = { frame: teakFrame, top: teakTop, boards: patioTeak }
const alloy = { frame: '#aeb8b9', top: '#959d9e', boards: ['#8b9697', '#939d9e', '#899395'] }

// Where the chairs stand. A sitter faces against `angle`, toward the table.
export function metalSeats(x, z, square = false) {
  const count = square ? 4 : 3
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count + (square ? 0 : 0.3)
    return { x: x + 0.79 * Math.sin(angle), z: z + 0.79 * Math.cos(angle), angle }
  })
}

export function metalTable(b, ground, x, z, square = false, finish = teak) {
  const { frame, top, boards } = finish
  const y = ground(x, z)
  if (square) b.box(x, y + 0.74, z, 0.89, 0.045, 0.89, top)
  else b.cyl(x, y + 0.74, z, 0.46, 0.045, top)
  b.cyl(x, y + 0.37, z, 0.043, 0.74, frame)
  b.cyl(x, y + 0.018, z, 0.25, 0.045, frame)
  for (const { x: u, z: v, angle: a } of metalSeats(x, z, square)) {
    const base = ground(u, v)
    const part = (l, h, d, w, H, D, color = frame) =>
      b.box(
        u + l * Math.cos(a) + d * Math.sin(a),
        base + h,
        v - l * Math.sin(a) + d * Math.cos(a),
        w,
        H,
        D,
        color,
        a,
      )
    for (const side of [-1, 1]) {
      part(side * 0.18, 0.43, 0.18, 0.03, 0.88, 0.03)
      part(side * 0.18, 0.215, -0.18, 0.03, 0.46, 0.03)
    }
    for (let k = -2; k <= 2; k++) part(0, 0.45, k * 0.08, 0.43, 0.036, 0.069, boards[(k + 2) % boards.length])
    for (let k = 0; k < 3; k++)
      part(0, 0.69 + k * 0.075, 0.18, 0.42, 0.057, 0.034, boards[(k + 1) % boards.length])
  }
}

// The view from Chen shows the same blue covers west of the big tree as
// along the north walk. The table positions and clear aisles stay fixed.
export function broadPatio(b, ground) {
  // Sparse red clusters in the lower western crowns, using the campus
  // flowering-leaf batch. Keep the same green silhouette at a distance.
  for (const [x, z, , height, lean, pitch, , spread] of broadLawn) {
    if (x >= -150) continue
    const base = ground(x, z)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + x
      const y = height * (0.659 + 0.103 * Math.sin(i * 1.8))
      const r = height * spread * (0.207 + 0.047 * Math.sin(i * 3.8))
      const w = 0.405 + 0.16 * Math.cos(i * 2)
      b.steps?.blooms?.push([
        x - lean * y + r * Math.sin(a), base + y, z + pitch * y + r * Math.cos(a), 0.3, w,
      ])
    }
  }
  const shade = new ConeGeometry(1.65, 0.42, 8)
  for (const [x, z, umbrella] of broadTables) {
    metalTable(b, ground, x, z, true, alloy)
    if (!umbrella) continue
    const y = ground(x, z)
    b.cyl(x, y + 1.33, z, 0.033, 2.66, '#263842')
    b.shape(shade, x, y + 2.48, z, 1, 1, 1, '#217a96')
  }
}
