import { painted } from './roomKit'
const black = '#272a2d'
const brass = '#c19253'
const pi = Math.PI

// A positive yaw turns the front (+z) toward +x. The seated view uses
// the game's opposite yaw convention and looks forward along -z.
export function bench(k, x, z, width, yaw, color, count = 2, arms = true, legs = true) {
  const { box, rounded, solid } = k.fixture(x, z, yaw)
  const cover = k.code === '019' ? 'leather' : 'upholstery'
  const span = (width - (arms ? 0.2 : 0)) / count
  solid(0, 0, width, 0.86, true, 0.92)
  rounded(0, 0.28, 0, width, 0.28, 0.85, color, cover)
  for (const s of [-1, 1]) {
    if (arms) rounded(s * (width / 2 - 0.063), 0.53, 0, 0.126, 0.5, 0.84, color, cover)
    if (legs) for (const t of [-1, 1]) box(s * (width / 2 - 0.12), 0.093, t * 0.33, 0.042, 0.186, 0.042, black)
  }
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) / 2) * span
    rounded(u, 0.441, 0.09, span - 0.018, 0.13, 0.635, color, cover)
    rounded(u, 0.665, -0.31, span - 0.014, 0.48, 0.215, color, cover, 0, -0.115)
    k.seats.push({ x: x + u * Math.cos(yaw), y: 1.23, z: z - u * Math.sin(yaw), yaw: pi - yaw })
  }
}

export function table(k, x, z, w, d, h, color, round = false) {
  k.solid(x, z, w, d, false, 0, h + (round ? .023 : .039))
  k.contact(x, z, w, d, 0.17)
  if (round) {
    k.drum(x, h, z, w, 0.045, d, color)
    k.drum(x, h / 2, z, 0.065, h, 0.065, color, 'metal')
    k.drum(x, 0.026, z, w * 0.55, 0.05, d * 0.55, color, 'metal')
  } else {
    k.rounded(x, h, z, w, 0.078, d, color, 'wood')
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        k.box(x + s * (w / 2 - 0.082), h / 2, z + t * (d / 2 - 0.082), 0.055, h, 0.055, black)
  }
}

export function chair(k, x, z, yaw, color, wood = false) {
  const { box, rounded, solid } = k.fixture(x, z, yaw)
  solid(0, 0, 0.49, 0.49, true, wood ? .85 : .97)
  const cover = wood ? 'wood' : 'upholstery'
  rounded(0, 0.45, 0, 0.49, 0.08, 0.48, color, cover)
  rounded(0, 0.782, -0.226, 0.48, wood ? 0.115 : 0.37, 0.063, color, cover, 0, -0.12)
  if (wood) for (let i = -2; i <= 2; i++) box(0.084 * i, 0.635, -0.213, 0.028, 0.32, 0.031, color, 'wood')
  // Reuse the rear legs as uprights. The wood variant has its own slats.
  const leg = (s, v, height) =>
    box(.188 * s, height / 2, v, .036, height, .036, wood ? color : black, wood ? 'wood' : 'matte')
  for (const s of [-1, 1]) {
    leg(s, wood ? -.19 : -.208, wood ? .45 : .72)
    leg(s, .19, .45)
  }
  k.seats.push({ x, z, y: 1.19, yaw: pi - yaw })
}

export function chandelier(k, x, z, h, y, r) {
  k.drum(x, (h + y) / 2, z, 0.033, h - y, 0.033, '#45372e')
  k.cone(x, y - 0.115, z, 0.35, 0.245, 0.35, brass, 'metal')
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      u = x + r * Math.sin(a),
      v = z + r * Math.cos(a)
    k.box(u, y, v, r * 0.55, 0.115, 0.06, brass, 'metal', a)
    k.drum(u, y + 0.174, v, 0.081, 0.26, 0.081, '#fff1c1', 'light')
    if (i % 3 === 0) {
      k.box(
        (u + x) / 2,
        y + 0.5,
        (v + z) / 2,
        0.021,
        Math.hypot(1, r),
        0.021,
        '#514031',
        'matte',
        a,
        -Math.atan(r),
      )
      k.box((u + x) / 2, y, (v + z) / 2, 0.043, 0.05, r, brass, 'metal', a)
    }
  }
}

// Diffuse garden light for the shallow leaded windows in older buildings.
export function clerestory(k, side, z, w, sill, top, arched = false) {
  const h = top - sill,
    x = side * (k.w - (arched ? 0.24 : 0.045))
  const tex = painted(192, 384, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#bcdeef')
    g.addColorStop(0.55, '#fff9d8')
    g.addColorStop(1, '#a4b478')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 480; i++) {
      const a = k.random() * W,
        b = H * (0.4 + k.random() * 0.65)
      c.fillStyle = i % 2 ? '#88964b23' : '#fff7ca36'
      c.beginPath()
      c.arc(a, b, 3 + k.random() * 16, 0, 2 * pi)
      c.fill()
    }
    if (arched) {
      c.fillStyle = '#e3dbce'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(W, 0)
      c.arc(W / 2, W / 2, W / 2, 0, pi, true)
      c.fill()
    }
  })
  const pane = k.panel(x, (sill + top) / 2, z, w, h, tex, (-side * pi) / 2)
  const frame = '#514b3f'
  for (let j = -2; j <= 2; j++)
    k.box(x - side * 0.03, (sill + top) / 2, z + (j * w) / 4, 0.077, h, 0.035, frame)
  for (let i = 0; i <= 6; i++) k.box(x - side * 0.034, sill + (h * i) / 6, z, 0.079, 0.032, w, frame)
  k.box(x - side * 0.072, sill, z, 0.22, 0.084, w + 0.14, '#e0d4bc')
  return pane
}

// Matching low cabinets in the two filmed games rooms.
export function poolTable(k, x, z, cloth) {
  const { box, drum, solid } = k.fixture(x, z, 0)
  const sides = [-1, 1]
  solid(0, 0, 2.87, 1.58, true, .9)
  for (const s of sides)
    for (const a of sides) drum(s * 1.1, 0.37, a * 0.51, 0.196, 0.74, 0.196, '#242329')
  box(0, 0.671, 0, 2.87, 0.22, 1.56, '#232329')
  box(0, 0.813, 0, 2.64, 0.064, 1.16, cloth)
  for (const s of sides) {
    // Leave the pockets open in both the cushion and the playing surface.
    for (const t of sides) {
      box(t * .652, .813, s * .613, 1.148, .064, .066, cloth)
      box(t * .652, .844, s * .719, 1.148, .126, .146, '#382e2e')
    }
    box(s * 1.37, .844, 0, .146, .126, 1.16, '#382e2e')
    box(s * 1.41, .841, 0, .064, .12, 1.56, '#382e2e')
    box(0, .841, s * .764, 2.74, .12, .056, '#382e2e')
    box(0, 0.863, s * 0.793, 2.88, 0.028, 0.017, '#d5cfc2', 'metal')
    box(s * 1.444, 0.863, 0, 0.017, 0.028, 1.59, '#d5cfc2', 'metal')
    for (let i = -4; i <= 4; i++) {
      if (i % 4 === 0) drum(i * .326, .783, s * .658, .155, .008, .155, '#0f0d0d')
      else box(i * 0.326, 0.912, s * 0.72, 0.036, 0.009, 0.036, '#f5ecd9', 'matte', pi / 4)
    }
  }
}

// The long side runs along x. Alternate rods carry a grip on opposite sides.
export function foosball(k, x, z, yaw = 0, cabinet = '#32231b') {
  const { box, drum } = k.fixture(x, z, yaw)
  const black = '#171514', sides = [-1, 1]
  k.solid(x, z, 1.35, 0.9, true, yaw, .92)
  for (const s of sides)
    for (const a of sides) box(s * 0.58, 0.3, a * 0.25, 0.09, 0.6, 0.09, cabinet, 'wood')
  box(0, 0.7, 0, 1.35, 0.2, 0.66, cabinet, 'wood')
  box(0, 0.805, 0, 1.27, 0.01, 0.58, '#384432')
  for (const s of sides) {
    box(0, 0.86, s * 0.31, 1.35, 0.12, 0.04, cabinet, 'wood')
    box(s * 0.655, 0.86, 0, 0.04, 0.12, 0.58, cabinet, 'wood')
  }
  for (let i = 0; i < 8; i++) {
    const u = -0.49 + i * 0.14,
      s = i % 2 ? 1 : -1
    drum(u, 0.875, s * 0.005, 0.016, 0.67, 0.016, '#66564a', 'metal', 0, pi / 2)
    drum(u, 0.875, s * 0.39, 0.036, 0.12, 0.036, black, 'matte', 0, pi / 2)
    for (const v of [-0.16, 0, 0.16])
      box(u, 0.855, v, 0.025, 0.07, 0.02, i % 2 ? '#8d5435' : black)
  }
}
