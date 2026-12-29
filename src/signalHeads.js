// Vehicle and pedestrian heads for the Hill Ave and California Blvd
// crossings, after A97, D39 and C36. Sizes are estimates from the photos.
// Both are centered on their coordinates and face [sin(a), cos(a)] in XZ.
const charcoal = '#1b2326',
  steel = '#374044',
  face = '#222426',
  rim = '#a7afaf',
  hand = '#d9552f'
const traffic = {
  low: { width: 0.47, height: 1.2, depth: 0.235, radius: 0.129, spacing: 0.37, visor: 0.12 },
  high: { width: 0.55, height: 1.36, depth: 0.29, radius: 0.153, spacing: 0.42, visor: 0.14 },
}
// Gap between a lens disc and the housing face.
const clear = 0.007
const back = 0.012

// Box placement in the head's own frame: across, up and out of the face.
const placer = (b, x, y, z, a) => (across, up, out, w, h, d, color) =>
  b.box(
    x + across * Math.cos(a) + out * Math.sin(a),
    y + up,
    z - across * Math.sin(a) + out * Math.cos(a),
    w,
    h,
    d,
    color,
    a,
  )

export function trafficHead(b, x, y, z, a, high = false) {
  const { width, height, depth, radius, spacing, visor } = traffic[high ? 'high' : 'low']
  const put = placer(b, x, y, z, a)
  put(0, 0, back / 2, width, height, depth - back, charcoal)
  put(0, 0, back / 2 - depth / 2, width, height, back, steel)
  const inner = radius + 0.002,
    line = 0.01,
    span = 2 * (inner + line),
    out = depth / 2 + 0.002
  for (const up of [spacing, 0, -spacing]) {
    put(
      0,
      up + radius + 0.025,
      depth / 2 + visor / 2 - 0.005,
      2 * radius + 0.07,
      0.025,
      visor,
      charcoal,
    )
    b.fine?.(() => {
      for (const side of [-1, 1]) {
        put(0, up + side * (inner + line / 2), out, span, line, 0.006, rim)
        put(side * (inner + line / 2), up, out, line, 2 * inner, 0.006, rim)
      }
    })
  }
}

// Appends red, amber and green as [x, y, z, yaw, axis, lamp, radius].
export function trafficBulbs(lights, x, y, z, a, high = false) {
  const { depth, radius, spacing } = traffic[high ? 'high' : 'low']
  const out = depth / 2 + clear
  const axis = Math.abs(Math.sin(a)) > 0.5 ? 1 : 0
  for (let j = 0; j < 3; j++)
    lights.push([
      x + out * Math.sin(a),
      y + (1 - j) * spacing,
      z + out * Math.cos(a),
      a,
      axis,
      j,
      radius,
    ])
}

// Across, up, width and height of four fingers, which close into a palm,
// and the thumb.
const palm = [
  [-0.044, -0.01, 0.032, 0.2],
  [-0.006, 0.005, 0.032, 0.23],
  [0.032, 0, 0.032, 0.22],
  [0.07, -0.0175, 0.032, 0.185],
  [-0.079, -0.047, 0.03, 0.09],
]

export function pedestrianHead(b, x, y, z, a) {
  const size = 0.46,
    depth = 0.218
  const put = placer(b, x, y, z, a)
  put(0, 0, 0, size, size, depth, charcoal)
  put(0, size / 2 + 0.012, 0, size + 0.03, 0.024, depth + 0.025, steel)
  put(0, 0, depth / 2 + 0.002, 0.39, 0.39, 0.008, face)
  put(0, 0.208, depth / 2 + 0.05, size, 0.022, 0.11, charcoal)
  b.fine?.(() => {
    for (const [across, up, w, h] of palm) put(across, up, depth / 2 + 0.009, w, h, 0.004, hand)
  })
}
