// Sandstone surround of the Arms south door. Sizes and relief are
// photographic estimates, not a measured drawing.
const sandstone = '#d3b995',
  cream = '#fff2da'
const oak = '#3f2a20',
  oakPanel = '#503527',
  shadow = '#261a15'
const glass = '#40505a',
  frame = '#412e29'
// Backs sit just inside the wall, so no face lies on the wall plane.
const seat = -0.02

export function armsPortal(box, u, threshold) {
  // Heights are measured from the landing; front is the outward projection.
  const slab = (x, low, high, width, front, color) =>
    box(
      u + x,
      threshold + (low + high) / 2,
      width,
      high - low,
      (front + seat) / 2,
      front - seat,
      color,
    )
  doorway(slab)
  pilasters(slab)
  balcony(slab)
  upperSash(slab)
  crown(slab)
}

function doorway(slab) {
  slab(0, 0, 2.72, 2.28, 0.05, oak)
  slab(0, 0.02, 2.7, 0.05, 0.11, shadow)
  for (const x of [-0.57, 0.57]) {
    slab(x, 0.25, 1.15, 0.8, 0.09, oakPanel)
    slab(x, 1.4, 2.5, 0.8, 0.09, oakPanel)
  }
  // Small paired pulls at standing height. The hardware and relief
  // profiles are an estimate at this scale.
  for (const x of [-0.16, 0.16]) {
    slab(x, 0.79, 1.26, 0.087, 0.119, '#503e29')
    slab(x, 0.85, 1.21, 0.042, 0.157, '#c9a46c')
  }
  for (const x of [-1.25, 1.25]) slab(x, 0, 2.72, 0.22, 0.26, sandstone)
  slab(0, 2.72, 3, 2.82, 0.3, cream)
  slab(0, 3.12, 3.68, 2.4, 0.1, sandstone)
}

function pilasters(slab) {
  for (const side of [-1, 1]) {
    slab(side * 1.94, 0, 0.4, 0.92, 0.24, sandstone)
    for (const x of [1.71, 2.17]) {
      slab(side * x, 0.4, 3.6, 0.3, 0.16, sandstone)
      slab(side * x, 0.65, 3.35, 0.12, 0.2, cream)
      slab(side * x, 3.6, 3.82, 0.4, 0.26, cream)
    }
  }
}

function balcony(slab) {
  slab(0, 3.82, 4.1, 4.88, 0.29, sandstone)
  for (const x of [-1.3, -0.45, 0.45, 1.3]) slab(x, 3.86, 4.08, 0.18, 0.33, cream)
  slab(0, 4.1, 4.42, 4.96, 0.55, cream)
}

function upperSash(slab) {
  slab(0, 4.42, 7.62, 1.8, 0.05, glass)
  for (const [x, width, front] of [
    [-0.45, 0.035, 0.09],
    [0, 0.07, 0.1],
    [0.45, 0.035, 0.09],
  ])
    slab(x, 4.44, 7.6, width, front, frame)
  for (const [y, height, front] of [
    [5.22, 0.03, 0.085],
    [6.02, 0.08, 0.11],
    [6.82, 0.03, 0.085],
  ])
    slab(0, y - height / 2, y + height / 2, 1.78, front, frame)
  for (const x of [-0.99, 0.99]) slab(x, 4.42, 7.62, 0.18, 0.22, sandstone)
  for (const side of [-1, 1]) {
    slab(side * 1.19, 4.45, 7.54, 0.168, 0.237, sandstone)
    slab(side * 1.19, 4.68, 7.15, 0.062, 0.249, cream)
    slab(side * 1.19, 7.29, 7.5, 0.32, 0.292, cream)
    slab(side * 1.19, 4.43, 4.64, 0.35, 0.265, cream)
    slab(side * 0.98, 4.35, 4.59, 0.184, 0.278, sandstone)
  }
  slab(0, 7.62, 7.84, 2.24, 0.26, cream)
}

function crown(slab) {
  slab(0, 7.84, 8, 1.9, 0.12, sandstone)
  slab(0, 8, 8.2, 2.6, 0.28, cream)
  slab(0, 8.2, 8.45, 1.8, 0.2, sandstone)
  slab(0, 8.45, 8.7, 1.1, 0.22, sandstone)
  slab(0, 8.7, 9.1, 0.42, 0.18, cream)
  slab(0, 8.22, 8.77, 0.45, 0.278, cream)
  slab(0, 8.32, 8.64, 0.272, 0.3, sandstone)
  for (const sign of [-1, 1]) {
    slab(0.41 * sign, 8.48, 8.815, 0.275, 0.247, cream)
    slab(0.69 * sign, 8.28, 8.568, 0.34, 0.237, cream)
    slab(1.15 * sign, 8.57, 8.78, 0.277, 0.222, sandstone)
  }
  for (const x of [-1.15, 1.15]) slab(x, 8.2, 8.62, 0.2, 0.18, cream)
}
