import { TorusGeometry } from 'three'

const wheel = new TorusGeometry(0.335, 0.024, 5, 28),
  iron = '#272f2c'
const { sin, cos, PI } = Math
// In the bike frame x runs between the axles. Keep one wheel template
// for the shop stands and the single parked bicycle in the east gallery.
export function parkedBike(b, x, y, z, frame, angle = -PI / 2) {
  const point = (u, h) => [x + u * cos(angle), y + h, z - u * sin(angle)]
  const beam = (a, h, c, k, color = frame, r = 0.034) =>
    b.box(
      ...point((a + c) / 2, (h + k) / 2),
      Math.hypot(c - a, k - h),
      r,
      r,
      color,
      angle,
      Math.atan2(k - h, c - a),
    )
  for (const j of [-0.53, 0.53]) {
    b.shape(wheel, ...point(j, 0.36), 1, 1, 1, iron, angle)
    for (let i = 0; i < 5; i++) {
      const u = sin((i * PI) / 5) * 0.33,
        v = cos((i * PI) / 5) * 0.33
      beam(j - u, 0.36 - v, j + u, 0.36 + v, '#a3aaa9', 0.009)
    }
  }
  beam(-0.53, 0.36, -0.07, 0.32)
  beam(-0.07, 0.32, -0.18, 0.93)
  beam(-0.53, 0.36, -0.18, 0.86)
  beam(-0.18, 0.86, 0.33, 0.82)
  beam(-0.07, 0.32, 0.33, 0.82)
  beam(0.53, 0.36, 0.27, 1.07)
  b.box(...point(-0.2, 0.96), 0.23, 0.07, 0.18, iron, angle)
  b.box(...point(0.27, 1.06), 0.04, 0.035, 0.55, iron, angle)
}
