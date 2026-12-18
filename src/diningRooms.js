// The earlier Chandler serving area. Dimensions and circulation estimated.
export function diningRoom({ box, solid, table, chair, W, D, H }) {
  const steel = '#a5adb1',
    dark = '#26272b',
    white = '#f4f1e9'
  const maple = '#cd945b'
  const light = (x, y, z, w, d) => box(x, y, z, w, 0.045, d, '#fff8e6', 0, 'lit')
  const counter = (x, z, w, d, color) => {
    solid(x, z, w, d)
    box(x, 0.09, z, w - 0.12, 0.18, d - 0.1, dark)
    box(x, 0.55, z, w, 0.91, d, color)
    box(x, 1.03, z, w + 0.08, 0.065, d + 0.07, white)
  }
  // Keep the central entry and return aisle clear.
  for (const s of [-1, 1]) {
    box(1.29 * s, 1.52, D - 0.22, 0.27, 3.04, 0.36, dark)
    box(0.65 * s, 1.09, D - 0.3, 0.94, 0.05, 0.055, steel)
    for (const z of [-1.45, 1.22, 3.95]) {
      const x = s * (W - 1.54)
      table(x, z, 1.55, maple)
      for (const dir of [-1, 1]) chair(x, z + dir * 0.91, maple, dir)
    }
    for (let i = -2; i <= 2; i++) {
      box(s * 3.3, H - 0.28, i * 3.12, 0.034, 0.55, 0.034, steel)
      box(s * 3.3, H - 0.55, i * 3.12, 0.39, 0.093, 0.39, '#fff7dc', 0, 'pot')
    }
  }
  box(0, 3.1, D - 0.22, 2.84, 0.26, 0.36, dark)
  box(0, 0.014, D - 1.2, 2.42, 0.025, 1.85, '#544737')
  for (const x of [-4.3, 0.6, 4.2]) {
    box(x, H - 0.19, 0, 0.35, 0.33, D * 2, dark)
    for (let i = -D + 1; i < D; i += 1.5) box(x, H - 0.19, i, 0.37, 0.35, 0.043, '#515257')
  }
  {
    // The documented public serving area, without assigning current menus.
    for (let i = -2; i <= 2; i++) {
      const x = 1.95 * i,
        z = -3.18 - i * i * 0.23
      counter(x, z, 1.94, 1.41, i % 2 ? '#c9a984' : '#e7d0aa')
      box(x, 1.09, z, 2, 0.09, 1.52, '#5b4b3b')
      for (const s of [-1, 1])
        box(x + s * 0.48, 0.55, z + 0.71, 0.93, 0.89, 0.04, s * i > 0 ? '#e3c186' : '#f6edd3')
      for (const s of [-1, 1]) box(x + s * 0.86, 1.37, z, 0.048, 0.54, 0.05, steel)
      box(x, 1.67, z, 1.94, 0.07, 0.86, steel)
      for (let j = -1; j <= 1; j++) box(x + j * 0.57, 1.2, z, 0.48, 0.1, 0.49, '#696a62')
      box(x, 2.86, z, 2.02, 0.41, 1.86, '#e9bd72')
      light(x, 2.64, z, 1.8, 0.37)
      box(x, 3.54, z, 0.055, 1, 0.055, steel)
      // Narrow curved ledge and stools on the public side of the cases.
      if (!i) continue
      const ledge = z + 1.64
      solid(x, ledge, 1.99, 0.52)
      box(x, 1.04, ledge, 2, 0.08, 0.52, steel)
      box(x, 0.52, ledge, 0.075, 1, 0.075, steel, 0, 'pot')
      solid(x, ledge + 0.6, 0.52, 0.52)
      box(x, 0.71, ledge + 0.6, 0.52, 0.12, 0.52, i % 2 ? '#718d81' : '#b7a246', 0, 'pot')
      box(x, 0.34, ledge + 0.6, 0.084, 0.69, 0.084, steel, 0, 'pot')
      box(x, 0.045, ledge + 0.6, 0.42, 0.07, 0.42, steel, 0, 'pot')
    }
    counter(0, -D + 0.74, 2 * W - 1.2, 1.08, steel)
    for (const x of [-4.5, -1.5, 1.5, 4.5]) {
      box(x, 2.21, -D + 0.19, 2.81, 2.34, 0.35, steel)
      box(x, 1.64, -D + 0.4, 2.52, 1.04, 0.13, '#484642')
      box(x, 2.26, -D + 0.8, 2.83, 0.41, 1.58, steel)
      light(x, 2.03, -D + 1, 2.48, 0.2)
    }
  }
}
