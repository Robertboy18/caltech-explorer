import { metalTable } from './metalTable'
// Esri World Imagery z20 tiles 180217–18 / 418387–88, south of Noyes.
// The paving and canopy centres follow the aerial. Heights and tiers are estimates.
const cx = -159.3,
  cz = -17
const shades = [
  [-155.5, -25.5],
  [-150.1, -20.9],
  [-150.4, -13.6],
]
const cafe = [
  [-161.8, -19.15],
  [-157.3, -19.55],
  [-157, -14.7],
]
export function courtPost(x, z, height, pad) {
  if (
    height < 0.91 &&
    Math.abs(x - cx) < 6 &&
    Math.abs(z - cz) < 6 &&
    cafe.some(([a, b]) => Math.hypot(x - a, z - b) < 1.06 + pad)
  )
    return true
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
    const white = '#fcfcf8',
      rim = '#dedfdf'
    const pt = (a, r, h) => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
    // Four bent steel tubes flare into the concentric frame.
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4
      b.cyl(...pt(a, 0.105, 0.82), 0.053, 1.94, white)
      for (let j = 0; j < 12; j++) {
        const arc = (t) => [
          0.105 + 1.28 * (1 - Math.cos(t)),
          1.78 + 1.28 * Math.sin(t),
        ]
        const [r, h] = arc((j * tau) / 48),
          [R, H] = arc(((j + 1) * tau) / 48)
        b.box(
          ...pt(a, (r + R) / 2, (h + H) / 2),
          Math.hypot(H - h, R - r) + 0.01,
          0.084,
          0.084,
          white,
          -a,
          Math.atan2(H - h, R - r),
        )
      }
    }
    b.cyl(x, y + 3.11, z, 0.68, 0.09, white)
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24
      b.box(...pt(a, 1.9, 3.09), 2.66, 0.08, 0.046, white, -a)
    }
    for (const r of [0.72, 1.38, 3.22]) {
      for (let j = 0; j < 64; j++) {
        const a = (tau * (j + 0.5)) / 64
        b.box(
          ...pt(a, r, 3.105),
          0.066,
          r > 3 ? 0.155 : 0.09,
          r * Math.tan(tau / 128) * 2 + 0.004,
          rim,
          -a,
        )
      }
    }
    // Narrow white louvers leave real openings between the radial ribs.
    for (let j = -39; j <= 39; j++) {
      const dz = j * 0.08,
        w = 2 * Math.sqrt(3.19 ** 2 - dz ** 2)
      b.box(x, y + 3.15, z + dz, w, 0.035, 0.058, white)
    }
  }
  for (const [x,z] of cafe) metalTable(b,ground,x,z)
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
  ctx.strokeStyle = '#fffaf0'
  for (const [radius, width] of [
    [3.34, 0.66],
    [5.32, 0.46],
  ]) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, 2 * Math.PI)
    ctx.lineWidth = width
    ctx.stroke()
  }
  ctx.restore()
}
