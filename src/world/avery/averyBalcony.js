// West gallery of Avery Dining Hall. Heights and plan sizes are estimates in
// metres from the January 2023 Tech view and 2025 student photos, not a survey.
// West is inferred from the handedness of those views. The photos do not show
// how the gallery is reached, so it has no stair, door or walkable surface.
const CREAM = '#e9dfca',
  PARAPET = '#efe7d6',
  TRIM = '#ddd0b6',
  GROUT = '#b7a488',
  FRAME = '#6d6a63',
  DARK = '#22282b'
const STONES = ['#706c4e', '#91897b', '#474540', '#7f7a5c', '#a0978a']
const PLEATS = ['#cfcfca', '#bfc0bc']

const PIER = 0.57,
  STONE = 0.61,
  STONE_TOP = 0.98,
  SHOULDER = 4.05,
  TOP = 6.13
const SOFFIT = 2.75,
  DECK = 3.05,
  RAIL = 4.1
const JOINT = 0.015,
  TILE = 0.02

// Bottom, top and the off-center joint of each stone course.
const COURSES = [
  [0, 0.24, 0.38],
  [0.255, 0.47, 0.62],
  [0.485, 0.73, 0.45],
  [0.745, 0.965, 0.68],
]

function stoneBase(k, x, z, pier) {
  const core = STONE - 0.03
  k.box(x, STONE_TOP / 2, z, core, STONE_TOP, core, GROUT)
  for (let side = 0; side < 4; side++) {
    const alongZ = side < 2,
      out = ((side % 2 ? 1 : -1) * (STONE - TILE)) / 2
    // Tiles on the two x faces cover the corners. The others fit between them.
    const length = alongZ ? STONE : STONE - TILE * 2
    COURSES.forEach(([bottom, top, split], course) => {
      const joint = length * ((side + pier) % 2 ? split : 1 - split) - length / 2
      const tiles = [
        [-length / 2, joint - JOINT / 2],
        [joint + JOINT / 2, length / 2],
      ]
      tiles.forEach(([from, to], i) => {
        const at = (from + to) / 2,
          y = (bottom + top) / 2,
          h = top - bottom
        const tint = STONES[(pier * 2 + side * 3 + course * 2 + i) % STONES.length]
        if (alongZ) k.box(x + out, y, z + at, TILE, h, to - from, tint)
        else k.box(x + at, y, z + out, to - from, h, TILE, tint)
      })
    })
  }
  k.box(x, STONE_TOP + 0.03, z, STONE + 0.05, 0.06, STONE + 0.05, TRIM)
}

function pierAt(k, x, z, pier) {
  const block = (bottom, top, w, d, tint) =>
    k.box(x, (bottom + top) / 2, z, w, top - bottom, d, tint)
  block(0, SHOULDER, PIER, PIER, CREAM)
  block(SHOULDER, 4.12, 0.51, 0.53, CREAM)
  block(4.12, 4.19, 0.44, 0.48, CREAM)
  block(4.19, 5.93, 0.36, 0.42, CREAM)
  block(5.93, 6.03, 0.46, 0.5, TRIM)
  block(6.03, TOP, 0.56, 0.58, CREAM)
  stoneBase(k, x, z, pier)
  k.solid(x, z, STONE, STONE, true, 0, TOP)
}

function gallery(k, left) {
  const length = k.d * 2
  const run = (x0, x1, y0, y1, tint) =>
    k.box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, length, tint)
  run(-k.w, left, SOFFIT, DECK, CREAM)
  run(left - 0.16, left, DECK, RAIL - 0.08, PARAPET)
  run(left - 0.2, left + 0.04, RAIL - 0.08, RAIL, TRIM)
  // The trim steps outward below the plain parapet.
  run(left, left + 0.04, SOFFIT, 2.87, TRIM)
  run(left, left + 0.08, 2.87, 3, CREAM)
  run(left, left + 0.12, 3, 3.1, TRIM)
}

// Everything on the west wall starts at its face and projects into the room.
function wallPart(k, z, y0, y1, width, depth, tint, finish) {
  k.box(-k.w + depth / 2, (y0 + y1) / 2, z, depth, y1 - y0, width, tint, finish)
}

function shadedWindow(k, z, width) {
  const part = (...args) => wallPart(k, ...args)
  const glassTop = 1.4,
    shade = 1.45,
    head = 2.5,
    count = 9
  part(z, 1.16, glassTop, width, 0.02, DARK)
  part(z, 1.1, 1.16, width + 0.16, 0.12, TRIM)
  part(z, glassTop, shade, width, 0.08, FRAME, 'metal')
  part(z, head, head + 0.08, width + 0.16, 0.1, TRIM)
  for (const side of [-1, 1]) {
    part(z + side * (width / 2 + 0.04), 1.16, head, 0.08, 0.1, TRIM)
    part(z + (side * width) / 6, 1.16, glassTop, 0.035, 0.05, FRAME, 'metal')
  }
  const fold = (head - shade) / count
  for (let i = 0; i < count; i++)
    part(z, shade + i * fold, shade + (i + 1) * fold, width, i % 2 ? 0.05 : 0.07, PLEATS[i % 2])
}

// The supplied wall is unbroken. A dark panel inside a deeper surround
// suggests the recess without cutting it.
function upperOpening(k, z) {
  const width = 1.9,
    bottom = 4.3,
    top = 6.5
  wallPart(k, z, bottom, top, width, 0.02, DARK)
  wallPart(k, z, bottom - 0.1, bottom, width + 0.24, 0.16, TRIM)
  wallPart(k, z, top, top + 0.12, width + 0.24, 0.14, CREAM)
  for (const side of [-1, 1])
    wallPart(k, z + side * (width / 2 + 0.06), bottom, top, 0.12, 0.14, CREAM)
}

function soffitLight(k, x, z) {
  k.box(x, SOFFIT - 0.02, z, 0.32, 0.04, 0.32, FRAME, 'metal')
  k.box(x, SOFFIT - 0.045, z, 0.24, 0.02, 0.24, '#ffedcb', 'light')
}

// The room supplies its walls, floor, ceiling and trusses. Rows are the pier
// centers along z, in ascending order. Left is their shared x centerline.
export function averyBalcony(k, rows, left) {
  gallery(k, left)
  rows.forEach((z, i) => pierAt(k, left, z, i))
  rows.slice(1).forEach((end, i) => {
    const z = (rows[i] + end) / 2
    shadedWindow(k, z, end - rows[i] - 0.9)
    upperOpening(k, z)
    soffitLight(k, (left - k.w) / 2, z)
  })
}
