// Six lanes per Caltech's SCIAC meet notes. Fit the measured lap to the
// map footprint. Straight length and finish location are approximations.
export const straight = 80,
  radius = (400 - 2 * straight) / (2 * Math.PI) - 0.3,
  lane = 1.22
export function track(c, paint) {
  c.save()
  c.translate(-117, 507)
  function oval(r) {
    c.beginPath()
    c.roundRect(-40 - r, -r, 80 + 2 * r, 2 * r, r)
  }
  if (!paint) {
    oval(radius + 6 * lane + 0.35)
    c.fillStyle = '#bc593a'
    c.fill()
    oval(radius)
    c.fillStyle = '#78a14e'
    c.fill()
  } else {
    c.strokeStyle = c.fillStyle = '#fffaf0'
    c.lineWidth = 0.105
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 1.08px sans-serif'
    for (let i = 0; i <= 6; i++) {
      const r = radius + i * lane
      oval(r)
      c.stroke()
      if (i === 6) break
      c.fillRect(39.94, r, 0.13, lane)
      c.save()
      c.translate(38.75, r + lane / 2)
      c.rotate(Math.PI / 2)
      c.fillText(String(i + 1), 0, 0)
      c.restore()
      // Stagger one full lap. Lane one is measured 30 cm from the curb.
      if (i) {
        c.save()
        c.translate(40, 0)
        c.rotate((-2 * Math.PI * (i * lane - 0.1)) / (r + 0.2))
        c.fillRect(-0.06, r, 0.12, lane)
        c.restore()
      }
      for (const x of [-30, 20]) {
        c.fillStyle = '#ffe174'
        c.fillRect(x, r, 0.16, 0.4)
        c.fillStyle = '#fffaf0'
      }
    }
  }
  c.restore()
}
export function wilson(c) {
  c.save()
  c.fillStyle = '#f8f4df'
  for (let x = -251; x < -240; x += 1.45) c.fillRect(x, 183, 0.71, 6)
  for (let x = -253; x < -237; x += 1.5) c.fillRect(x, 208, 0.78, 3.6)
  for (let z = 191; z < 205; z += 1.45) c.fillRect(-258, z, 4, 0.76)
  for (let z = 191; z < 205; z += 1.45) c.fillRect(-235, z, 4, 0.76)
  c.translate(-246, 258)
  c.rotate(-0.0038)
  c.translate(246, -258)
  for (const x of [-249.1, -242.9]) c.fillRect(x, 258, 0.19, 289)
  c.fillStyle = '#f8ce56'
  for (const x of [-246.25, -245.75]) c.fillRect(x, 213, 0.18, 334)
  c.restore()
}
const planters = [
  [-176, 401.2, 1.9],
  [-188.05, 399.07, 0.56],
  [-179.35, 412.93, 0.56],
]
export function courtBarrier(x, z, height, pad) {
  if (height > 1.5) return false
  if (Math.abs(z - 210) < 0.33 + pad && Math.abs(x + 267) < 6.5 + pad)
    return true
  if (height > 1 || z < 397 || z > 415) return false
  return planters.some(
    ([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < (r + pad) ** 2,
  )
}
export function athletics(b, ground, sign) {
  const stone = '#d7bf98',
    metal = '#2c3739'
  function planter(x, z, r) {
    const y = ground(x, z)
    b.cyl(x, y + 0.22, z, r, 0.56, stone)
    b.cyl(x, y + 0.51, z, r + 0.05, 0.09, '#efdbc0')
    b.cyl(x, y + 0.59, z, r * 0.87, 0.18, '#465e2c')
    for (let i = 0; i < 7; i++)
      b.cyl(
        x + Math.cos(i * 0.898) * r * 0.55,
        y + 0.7,
        z + Math.sin(i * 0.898) * r * 0.55,
        r * 0.31,
        0.35 + 0.09 * Math.sin(i * 4),
        i % 2 ? '#637f3e' : '#516938',
      )
  }
  for (const item of planters) planter(...item)
  // Monument at the California / Wilson corner, facing the boulevard.
  b.box(-267, ground(-267, 210) + 0.64, 210, 13, 1.55, 0.65, stone)
  sign(-267, 209.58, 1, 11, 'POLYTECHNIC SCHOOL', Math.PI, stone, metal, 0.88)
  sign(
    -267,
    209.58,
    0.39,
    9,
    '1030 E. CALIFORNIA  •  PARKING ON WILSON AVE',
    Math.PI,
    stone,
    metal,
    0.35,
  )
  for (const x of [-253, -237]) {
    const z = x === -253 ? 207 : 188,
      y = ground(x, z)
    b.cyl(x, y + 2.4, z, 0.08, 5, metal)
    sign(
      x,
      z,
      4.52,
      3.2,
      'California Blvd',
      x === -253 ? Math.PI : 0,
      '#225a44',
      '#ffffff',
      0.52,
    )
    sign(
      x,
      z,
      3.97,
      2.6,
      'Wilson Ave',
      x === -253 ? Math.PI / 2 : -Math.PI / 2,
      '#225a44',
      '#ffffff',
      0.5,
    )
  }
}
export function pitchDetails(c) {
  c.strokeStyle = c.fillStyle = '#fffdf0'
  c.lineWidth = 0.13
  c.strokeRect(-50, -30, 100, 60)
  c.beginPath()
  c.arc(0, 0, 9.15, 0, 2 * Math.PI)
  c.stroke()
  for (const s of [-1, 1]) {
    c.strokeRect(s * 50, -20, -s * 16, 40)
    c.strokeRect(s * 50, -9, -s * 5, 18)
  }
  c.fillRect(-0.065, -30, 0.13, 60)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.beginPath()
    c.arc(
      39,
      0,
      9.15,
      Math.PI - Math.acos(5 / 9.15),
      Math.PI + Math.acos(5 / 9.15),
    )
    c.stroke()
    for (const y of [-30, 30]) {
      c.beginPath()
      c.arc(
        50,
        y,
        1,
        y > 0 ? Math.PI : Math.PI / 2,
        y > 0 ? Math.PI * 1.5 : Math.PI,
      )
      c.stroke()
    }
    c.beginPath()
    c.arc(39, 0, 0.19, 0, 2 * Math.PI)
    c.fill()
    c.restore()
  }
  c.beginPath()
  c.arc(0, 0, 0.2, 0, Math.PI * 2)
  c.fill()
}
