import { painted } from '../../interiors/roomKit'

// The two-table bay in H2I's views D and E. The other views show cabinet,
// table and rack construction. Extents are estimated from the ceiling grid.
const black = '#202327',
  aluminum = '#c0c1bb',
  maple = '#e9b46d',
  sides = [-1, 1]

function cases(f, count, tall = false) {
  const width = 0.61 * count
  f.solid(0, 0.34, width, 0.68)
  f.box(0, 0.065, 0.31, width, 0.13, 0.6, '#4d4740')
  if (!tall) {
    f.box(0, 0.9, 0.354, width + 0.02, 0.046, 0.718, black)
    f.box(0, 1.014, 0.05, width, 0.208, 0.102, '#474948')
    f.box(0, 1.442, 0.298, width, 0.029, 0.053, '#fff4d5', 'light')
  }
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.61
    const bottom = tall ? 0.12 : 1.47
    const height = 2.34 - bottom
    const depth = tall ? 0.57 : 0.346
    f.box(x, bottom + height / 2, 0.015, 0.61, height, 0.032, '#80572f', 'wood')
    for (const s of sides) {
      f.box(x + s * 0.278, bottom + height / 2, depth / 2, 0.055, height, depth, maple, 'wood')
      f.box(
        x,
        bottom + height / 2 + s * (height / 2 - 0.037),
        depth / 2,
        0.515,
        0.074,
        depth,
        maple,
        'wood',
      )
    }
    for (let y = bottom + 0.29; y < 2.25; y += 0.279)
      f.box(x, y, depth * 0.46, 0.52, 0.02, depth * 0.89, '#e1b47d', 'wood')
    f.box(x, bottom + height / 2, depth, 0.503, height - 0.14, 0.01, '#aec4c9', 'glass')
    const pull = x + (i % 2 ? -1 : 1) * 0.28
    f.box(pull, tall ? 1.15 : 1.67, depth + 0.025, 0.019, 0.164, 0.039, aluminum, 'metal')
    if (tall) continue
    f.box(x, 1.047, 0.108, 0.107, 0.052, 0.012, '#dddace')
    for (const dx of [-0.024, 0.024]) f.box(x + dx, 1.045, 0.116, 0.014, 0.018, 0.009, '#867f74')
    if (i % 5 === 2) continue // knee space
    f.box(x, 0.492, 0.318, 0.607, 0.762, 0.63, '#ad783e', 'wood')
    let y = 0.876
    for (const h of [0.113, 0.113, 0.113, 0.177, 0.239]) {
      f.box(x, y - h / 2, 0.641, 0.604, h - 0.005, 0.043, maple, 'wood')
      f.box(x, y - 0.047, 0.688, 0.157, 0.012, 0.013, aluminum, 'metal')
      for (const s of sides)
        f.box(x + s * 0.071, y - 0.047, 0.67, 0.012, 0.012, 0.038, aluminum, 'metal')
      y -= h
    }
  }
}

function optics(k, x, z, top) {
  const f = k.fixture(x, z, 0)
  f.solid(0, 0, 1.24, 3.66, false)
  k.contact(x, z, 1.06, 3.35, 0.09)
  for (const s of sides) k.contact(x, z + s * 1.21, 1.22, 0.195, 0.3)
  f.box(0, 0.796, 0, 1.22, 0.29, 3.66, black, 'metal')
  f.box(0, 0.948, 0, 1.22, 0.016, 3.66, aluminum, 'metal')
  f.panel(0, 0.957, 0, 1.22, 3.66, top, 0, -Math.PI / 2)
  for (const s of sides) {
    f.box(0, 0.034, s * 1.21, 1.22, 0.062, 0.195, '#747578', 'metal')
    for (const a of sides) {
      f.drum(s * 0.43, 0.355, a * 1.21, 0.26, 0.612, 0.26, black)
      for (const y of [0.09, 0.572])
        f.drum(s * 0.43, y, a * 1.21, 0.273, 0.039, 0.273, '#15181b', 'metal')
    }
  }
  // Suspended extrusions, lower perforated deck, cable trays and service lines.
  for (const y of [1.97, 2.13, 2.46]) {
    for (const s of sides) {
      f.box(s * 0.522, y, 0, 0.041, 0.046, 3.347, aluminum, 'metal')
      f.box(s * 0.544, y, 0, 0.005, 0.011, 3.349, '#474e54')
      f.box(0, y, s * 1.655, 1.053, 0.044, 0.045, aluminum, 'metal')
      f.box(0, y, s * 1.68, 1.064, 0.011, 0.007, '#535453')
    }
  }
  for (const s of sides) {
    f.box(s * 0.557, 2.43, 0, 0.078, 0.08, 3.41, black)
    f.box(s * 0.31, 1.992, 0, 0.19, 0.032, 3.22, '#fbfaf3', 'light')
    for (const v of [-1.65, 0, 1.65]) {
      f.box(s * 0.522, 2.51, v, 0.043, 1.074, 0.046, aluminum, 'metal')
      f.box(s * 0.546, 2.51, v, 0.006, 1.074, 0.011, '#565b5f')
      for (const y of [1.97, 2.46]) f.box(s * 0.522, y, v, 0.064, 0.08, 0.063, '#787c7e', 'metal')
    }
  }
  f.box(0, 2.1, 0, 1.015, 0.04, 3.32, '#bcb9ae', 'metal')
  for (let i = -4; i <= 4; i++) f.drum(0, 2.074, i * 0.366, 0.102, 0.017, 0.102, black)
}

export function mooreLab(k) {
  const { box, w, d, h } = k
  for (let i = -6; i <= 6; i++) box(i * 0.61, h - 0.008, 0, 0.018, 0.014, 2 * d, '#b7b5b0')
  for (let i = -4; i <= 4; i++) box(0, h - 0.009, i * 1.22, 2 * w, 0.015, 0.017, '#b7b5b0')
  for (const s of sides) {
    for (let i = -3; i <= 3; i += 2)
      box(s * 2.745, h - 0.023, i * 1.22 + 0.61, 0.587, 0.031, 1.188, '#fffdf7', 'light')
    for (const z of [-2.75, 2.75]) {
      box(s * 2.135, h - 0.021, z, 0.58, 0.02, 0.58, '#d2cbc2')
      for (let i = -8; i <= 8; i++)
        box(s * 2.135, h - 0.034, z + i * 0.031, 0.49, 0.016, 0.012, '#95928a')
    }
    box(0, 0.052, s * (d - 0.02), 2 * w, 0.105, 0.043, '#555454')
  }
  cases(k.fixture(w, -0.305, -Math.PI / 2), 13)
  cases(k.fixture(-w, 1.22, Math.PI / 2), 8)
  cases(k.fixture(-w, -2.13, Math.PI / 2), 2, true)
  cases(k.fixture(w - 1.53, d, Math.PI), 2, true)
  const top = painted(512, 1536, (c, W, H) => {
    c.fillStyle = '#c4c2bd'
    c.fillRect(0, 0, W, H)
    for (let y = 5; y < H; y += 10)
      for (let x = 5; x < W; x += 10) {
        c.fillStyle = '#f7f7f4'
        c.fillRect(x - 1.5, y - 1, 3, 3)
        c.fillStyle = '#343537'
        c.fillRect(x - 1.5, y - 1.6, 3, 2.7)
      }
  })
  for (const s of sides) optics(k, s * 1.27, -0.37, top)
  // Full-width overhead track with the folded blackout divider at the far wall.
  box(0, 2.703, -0.36, 0.138, 0.22, 8.98, black)
  for (const s of sides)
    for (let y = 2.832; y <= 2.99; y += 0.065)
      box(s * 0.103, y, -0.36, 0.012, 0.014, 9, aluminum, 'metal')
  for (let i = -23; i < 24; i++) box(0, 2.91, i * 0.181 - 0.36, 0.22, 0.142, 0.012, aluminum, 'metal')
  for (let j = 0; j < 21; j++)
    k.drum(
      0.36 + j * 0.069,
      1.3,
      -d + 0.22 + 0.06 * (j % 2),
      0.094,
      2.56,
      0.154,
      j % 2 ? '#22242a' : '#15161a',
    )
  k.solid(1.05, -d + 0.24, 1.55, 0.32)
  for (const x of [-0.105, 0.105]) box(x, 1.51, -d + 0.42, 0.07, 3.02, 0.087, '#f0e9cd')
  k.solid(0, -d + 0.42, 0.28, 0.09)
  box(-1.97, 1.525, -d + 0.049, 2.84, 1.218, 0.055, aluminum, 'metal')
  box(-1.97, 1.525, -d + 0.082, 2.797, 1.164, 0.021, '#f2f1ec', 'metal')
  box(-1.97, 0.921, -d + 0.11, 2.82, 0.027, 0.108, aluminum, 'metal')
  box(-3.63, 1.67, -d + 0.071, 0.59, 0.058, 0.145, '#49453f')
  box(-1.28, 2.34, -d + 0.06, 0.126, 0.156, 0.085, '#a94830')
  box(0, 1.073, d - 0.033, 1.14, 2.146, 0.085, '#675140')
  box(0, 1.048, d - 0.079, 1.046, 2.096, 0.038, maple, 'wood')
  box(0.412, 1.023, d - 0.14, 0.18, 0.038, 0.083, black)
  box(0, 0.158, d - 0.101, 1.044, 0.312, 0.018, '#686763', 'metal')
  return { customDoor: true, spawn: { x: -0.245, z: 3.98, yaw: 0.265, pitch: -0.112 } }
}
