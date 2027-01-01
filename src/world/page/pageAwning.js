// Page courtyard entrance below a shallow ribbed metal awning. The opening and
// awning widths follow the photo; heights, bar levels and hardware are estimated.
// The courtyard paving turns in at x=175.68 and 177.65.
export const pageCenter = 176.66
export const PAGE_AWNING = Object.freeze({
  width: 3.19,
  back: Object.freeze({ z: 58.88, y: 2.48 }),
  front: Object.freeze({ z: 60.5, y: 2.05 }),
  thickness: 0.045,
  ribs: 15,
  ribWidth: 0.044,
  ribHeight: 0.032,
  opening: 1.97,
  doorZ: 59.02,
  head: 1.95,
  grade: -0.45,
})
const cream = '#e8e0cc',
  trim = '#ddd6c6',
  glass = '#415c6b',
  seam = '#4b4a45'
const metal = '#c9c5bb',
  fascia = '#b9b5ab',
  kick = '#8b8a84'

// Centre line of the board, shared with the ribs and fascia.
export function pageAwningY(z) {
  const { back, front } = PAGE_AWNING
  return back.y + ((front.y - back.y) * (z - back.z)) / (front.z - back.z)
}

export function awningContact(solids) {
  const { width, back, front } = PAGE_AWNING
  const left = pageCenter - width / 2,
    right = pageCenter + width / 2
  solids.canopy(
    [
      [left, back.y, back.z],
      [right, back.y, back.z],
      [right, front.y, front.z],
    ],
    [
      [left, back.z],
      [right, back.z],
      [right, front.z],
      [left, front.z],
    ],
  )
}

function door(b, x) {
  const { opening, doorZ, head, grade } = PAGE_AWNING
  const tall = head + 0.01 - grade,
    middle = grade + tall / 2
  b.box(x, middle, 58.995, opening + 0.02, tall, 0.17, cream)
  for (const s of [-1, 1]) {
    b.box(x + s * (opening / 2 + 0.05), middle, doorZ, 0.1, tall, 0.22, trim)
    const leaf = x + s * 0.49
    b.box(leaf, 0.83, 59.082, 0.8, 2, 0.012, glass)
    for (const y of [0.52, 1.18]) b.box(leaf, y, 59.095, 0.82, 0.045, 0.026, cream)
    b.box(leaf, -0.32, 59.085, 0.8, 0.18, 0.022, kick)
    b.box(x + s * 0.055, 0.78, 59.1, 0.028, 0.22, 0.05, kick)
  }
  b.box(x, middle, 59.079, 0.012, tall - 0.04, 0.012, seam)
  b.box(x, head + 0.05, 59.025, opening + 0.24, 0.1, 0.24, trim)
}

export function pageAwning(b, x) {
  door(b, x)
  const { width, back, front, thickness, ribs, ribWidth, ribHeight } = PAGE_AWNING
  const run = front.z - back.z,
    drop = back.y - front.y
  const length = Math.hypot(run, drop),
    pitch = Math.atan2(drop, run)
  const z = (back.z + front.z) / 2,
    y = pageAwningY(z)
  b.box(x, y, z, width, thickness, length, metal, 0, 0, pitch)
  // Seat each rib just inside the board so neither face is coplanar.
  const lift = (thickness + ribHeight) / 2 - 0.004
  const ribZ = z + lift * Math.sin(pitch),
    ribY = y + lift * Math.cos(pitch)
  const spread = width - 0.14
  for (let i = 0; i < ribs; i++)
    b.box(
      x + spread * (i / (ribs - 1) - 0.5),
      ribY,
      ribZ,
      ribWidth,
      ribHeight,
      length - 0.04,
      metal,
      0,
      0,
      pitch,
    )
  b.box(x, front.y - 0.012, front.z, width + 0.024, 0.09, 0.045, fascia)
}
