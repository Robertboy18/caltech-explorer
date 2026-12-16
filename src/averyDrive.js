// Centreline estimated from the Holliston curb and the low points in the
// survey. The final straight ends at the north wall between x=188.57 and 195.89.
const cx = 198.25,
  cz = -342.6,
  radius = 6
const turn = (Math.PI * radius) / 2,
  gate = -335.12
const start = 217
const run = start - cx + turn + gate - cz
function section(x, z) {
  if (x >= cx) return [start - x, z - cz + radius]
  if (z >= cz) return [start - cx + turn + z - cz, x - cx + radius]
  return [
    start - cx + radius * Math.atan2(cx - x, cz - z),
    radius - Math.hypot(x - cx, z - cz),
  ]
}
function level(t) {
  return 4.03 - 2.26 * Math.max(0, Math.min(1, t / run))
}
export function drivewayGrade(x, z, h) {
  const [t, d] = section(x, z)
  const apron = 4.94 - 0.91 * Math.max(0, Math.min(1, (x - 194) / 16))
  const blend = Math.min(
    1,
    (x - 181) / 5,
    (219 - x) / 2,
    (z + 356) / 5,
    (-331 - z) / 3.7,
  )
  const edge = Math.max(0, Math.min(1, (Math.abs(d) - 3.17) / 3.15))
  const target = level(t) * (1 - edge) + apron * edge
  return h + (target - h) * Math.max(0, blend)
}
export function drivewayBarrier(x, z, h, pad) {
  if (x < 187 || x > 216 || z < -351 || z > -334) return false
  const [t, d] = section(x, z)
  if (t >= run - pad && Math.abs(d) < 3.5 + pad) return h < 3.2
  return (
    t > 2 &&
    t < run &&
    Math.abs(Math.abs(d) - 3.34) < 0.32 + pad &&
    h < 5.25 - level(t)
  )
}
export function drivePaint(c) {
  c.save()
  c.beginPath()
  c.moveTo(221.5, cz - radius)
  c.lineTo(cx, cz - radius)
  c.arc(cx, cz, radius, -Math.PI / 2, -Math.PI, true)
  c.lineTo(cx - radius, gate)
  c.lineWidth = 6.75
  c.strokeStyle = '#868585'
  c.stroke()
  c.restore()
}
export function garage(b) {
  const x = cx - radius,
    y = level(run),
    iron = '#383b3c',
    stone = '#d2c6b4'
  // Recessed grille and lintel just outside the mapped foundation.
  const box = (u, v, w, h, d, color) =>
    b.box(x + u, y + v, gate - 0.1, w, h, d, color)
  box(0, 1.42, 6.58, 2.86, 0.1, '#181c20')
  for (let i = -21; i <= 21; i++) box(i * 0.147, 1.39, 0.055, 2.78, 0.18, iron)
  for (const v of [0.11, 0.91, 1.89, 2.72])
    box(0, v, 6.42, 0.105, 0.21, '#606265')
  box(0, 2.95, 7.1, 0.34, 0.42, stone)
  for (const s of [-1, 1]) {
    box(s * 3.32, 1.39, 0.38, 2.8, 0.42, stone)
    const stations = []
    for (let i = 0; i <= 18; i++)
      stations.push([215 - ((215 - cx) * i) / 18, cz - radius, 0])
    for (let j = 1; j <= 24; j++) {
      const a = (j * Math.PI) / 48
      stations.push([cx - radius * Math.sin(a), cz - radius * Math.cos(a), a])
    }
    stations.push([x, gate, Math.PI / 2])
    let prev
    for (const [u, v, a] of stations) {
      const t = section(u, v)[0]
      const top = 4.94 - 0.91 * Math.max(0, Math.min(1, (u - 194) / 16)) + 0.32
      const point = (d, h) => [
        u + s * d * Math.sin(a),
        h,
        v + s * d * Math.cos(a),
      ]
      const row = [
        point(3.04, level(t) - 0.22),
        point(3.04, top),
        point(3.74, top),
        point(3.74, level(t) - 0.22),
      ]
      if (prev) {
        for (let i = 0; i < 3; i++)
          b.quad(
            prev[i],
            prev[i + 1],
            row[i + 1],
            row[i],
            i === 1 ? '#eee4d6' : stone,
          )
      } else b.quad(...row, stone)
      prev = row
    }
  }
}
