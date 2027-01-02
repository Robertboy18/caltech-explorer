import * as T from 'three'

// West wall of the small paved court between Page and Lloyd.
// The key and backboard position follow the aerial. Heights are estimated.
export function halfCourt(b, ground) {
  const x = 194.86,
    z = 39.05,
    y = ground(x, z)
  const paint = '#f0ece2',
    iron = '#37414a'
  b.box(194.25, y + 1.83, z, 0.14, 3.8, 0.14, iron)
  b.box(194.55, y + 3.6, z, 0.74, 0.13, 0.12, iron)
  b.box(x, y + 3.49, z, 0.09, 1.13, 1.83, paint)
  b.box(x + 0.05, y + 3.29, z, 0.03, 0.49, 0.65, '#ac4225')
  b.box(x + 0.07, y + 3.29, z, 0.025, 0.41, 0.57, paint)
  b.shape(
    new T.TorusGeometry(0.23, 0.019, 6, 24),
    x + 0.31,
    y + 3.05,
    z,
    1,
    1,
    1,
    '#df4c1c',
    0,
    0,
    Math.PI / 2,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    b.box(
      x + 0.31 + 0.19 * Math.sin(a),
      y + 2.86,
      z + 0.19 * Math.cos(a),
      0.012,
      0.39,
      0.012,
      paint,
      a,
      0,
      0.18,
    )
  }
  for (const r of [0.15, 0.18, 0.21])
    b.shape(
      new T.TorusGeometry(r, 0.009, 4, 16),
      x + 0.31,
      y + 2.67 + (r - 0.15) * 4,
      z,
      1,
      1,
      1,
      paint,
      0,
      0,
      Math.PI / 2,
    )
}
export function paintKey(c) {
  c.save()
  c.translate(194.1, 39.05)
  c.fillStyle = '#b2a899'
  c.fillRect(0, -6.3, 12, 12.6)
  c.strokeStyle = '#fff8df'
  c.lineWidth = 0.105
  c.strokeRect(0, -1.84, 5.8, 3.68)
  c.beginPath()
  c.arc(5.8, 0, 1.84, -Math.PI / 2, Math.PI / 2)
  c.stroke()
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      c.strokeRect(1.3 + i * 0.92, s * 1.84, 0.05, s * 0.23)
  c.restore()
}
