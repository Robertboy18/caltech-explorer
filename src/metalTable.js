import { patioTeak, teakFrame, teakTop } from './commons'

export function metalTable(b, ground, x, z, square = false) {
  const count = square ? 4 : 3,
    tau = Math.PI * 2

  const y = ground(x, z)
  if (square) b.box(x, y + 0.74, z, 0.89, 0.045, 0.89, teakTop)
  else b.cyl(x, y + 0.74, z, 0.46, 0.045, teakTop)
  b.cyl(x, y + 0.37, z, 0.043, 0.74, teakFrame)
  b.cyl(x, y + 0.018, z, 0.25, 0.045, teakFrame)
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count + (square ? 0 : 0.3)
    const u = x + 0.79 * Math.sin(a),
      v = z + 0.79 * Math.cos(a),
      base = ground(u, v)
    const part = (l, h, d, w, H, D, color = teakFrame) =>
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
    for (let k = -2; k <= 2; k++) part(0, 0.45, k * 0.08, 0.43, 0.036, 0.069, patioTeak[(k + 2) % patioTeak.length])
    for (let k = 0; k < 3; k++)
      part(0, 0.69 + k * 0.075, 0.18, 0.42, 0.057, 0.034, patioTeak[k + 1])
  }
}
