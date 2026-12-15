// Esri World Imagery z20 tiles 180217–18 / 418387–88, south of Noyes.
// The paving and canopy centres follow the aerial. Heights and tiers are estimates.
const cx = -159.3,
  cz = -17
const shades = [
  [-155.5, -25.5],
  [-150.1, -20.9],
  [-150.4, -13.6],
]
export function courtPost(x, z, height, pad) {
  return (
    height < 3.6 &&
    x > -157 &&
    x < -148 &&
    shades.some(([a, b]) => Math.hypot(x - a, z - b) < pad + 0.11)
  )
}
export function heartCourt(b, ground) {
  const tau = Math.PI * 2
  for (const [x, z] of shades) {
    const y = ground(x, z)
    b.cyl(x, y + 1.73, z, 0.105, 3.6, '#514c43')
    b.cyl(x, y + 0.12, z, 0.22, 0.32, '#999184')
    const edge = (a) => {
      const r = 3.04 + 0.29 * Math.cos(3 * a)
      return [
        x + r * Math.cos(a),
        y + 3.12 + 0.16 * Math.cos(3 * a),
        z + r * Math.sin(a),
      ]
    }
    for (let i = 0; i < 24; i++) {
      const u = edge((i * tau) / 24),
        v = edge(((i + 1) * tau) / 24),
        top = [x, y + 3.75, z]
      const low = ([a, h, c]) => [a, h - 0.075, c]
      b.quad(top, v, u, top, '#fff8df')
      b.quad(low(top), low(u), low(v), low(top), '#e7d9bd')
      b.quad(u, v, low(v), low(u), '#cbb898')
    }
  }
  // Leave the west and south approaches open.
  for (let j = 0; j < 2; j++) {
    const r = 5.14 + j * 0.57
    for (let i = 0; i < 24; i++) {
      const a = -1.89 + ((i + 0.5) * 2.46) / 24
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a)
      b.tread(
        x,
        ground(x, z) - 0.09 + j * 0.13,
        z,
        0.59,
        0.46,
        r * 0.104,
        j ? '#d9cbb6' : '#ebdfcc',
        -a,
      )
    }
  }
}
export function heartPaving(ctx) {
  ctx.save()
  ctx.translate(cx, cz)
  ctx.beginPath()
  ctx.arc(0, 0, 5.6, 0, 2 * Math.PI)
  ctx.fillStyle = '#9a9286'
  ctx.fill()
  ctx.rotate(-0.39)
  ctx.beginPath()
  ctx.moveTo(0, -2.05)
  ctx.bezierCurveTo(-2.3, -5.3, -6.8, -0.7, 0, 4.2)
  ctx.bezierCurveTo(6.8, -0.7, 2.3, -5.3, 0, -2.05)
  ctx.lineWidth = 0.64
  ctx.strokeStyle = '#fff2d9'
  ctx.stroke()
  ctx.restore()
}
