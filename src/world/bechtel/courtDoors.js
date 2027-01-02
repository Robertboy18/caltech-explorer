// View-only court doors and glazed return on the Bechtel back wall.
// Estimated from WSP and the 2019 courtyard photo. y is relative to the Bechtel base.
import { westPlan } from '../../gameplay/northLevels'
const { back: WALL, top, soffit } = westPlan
const LEVELS = [{ floor: 0, top: 3.75 }, { floor: top, top: soffit }]
const DOOR = { left: 38.41, right: 39.39, height: 2.25, casing: 0.06 }
const GLASS = { left: 35.65, right: 36.94, mullion: 0.07, rail: 0.07, transom: 2.35 }
const TINT = {
  leaf: 0x292b2c, casing: 0x1b1d1e, mullion: 0x111315, glass: 0x26343a,
  metal: 0x8b8f90, plaque: 0xb4b5b0, reader: 0x202224,
}

// back and front are distances out from the wall towards the viewer (negative Z).
const slab = (draw, x0, x1, y0, y1, back, front, tint) => draw(
  (x0 + x1) / 2, (y0 + y1) / 2, WALL - (back + front) / 2,
  x1 - x0, y1 - y0, front - back, tint,
)

function door(draw, floor, compact) {
  const { left, right, casing } = DOOR
  const head = floor + DOOR.height
  slab(draw, left, right, floor + 0.025, head, 0.005, 0.035, TINT.leaf)
  slab(draw, left - casing, left, floor, head, 0, 0.07, TINT.casing)
  slab(draw, right, right + casing, floor, head, 0, 0.07, TINT.casing)
  slab(draw, left - casing, right + casing, head, head + casing, 0, 0.07, TINT.casing)
  if (compact) return
  slab(draw, left, right, floor, floor + 0.025, 0, 0.11, TINT.metal)
  // Lever on its rose and the pale round plaque in the courtyard photo.
  slab(draw, 39.25, 39.31, floor + 0.99, floor + 1.05, 0.035, 0.06, TINT.metal)
  slab(draw, 39.17, 39.3, floor + 1.005, floor + 1.035, 0.06, 0.1, TINT.metal)
  slab(draw, 38.81, 38.99, floor + 1.565, floor + 1.675, 0.035, 0.047, TINT.plaque)
  for (const v of [1.53,1.675])
    slab(draw, 38.845, 38.955, floor+v, floor+v+.035, 0.035, 0.047, TINT.plaque)
  slab(draw, 39.55, 39.65, floor + 1.08, floor + 1.26, 0, 0.035, TINT.reader)
  slab(draw, 39.575, 39.625, floor + 1.19, floor + 1.22, 0.035, 0.042, TINT.metal)
}

function glazing(draw, { floor, top }, compact) {
  const { left, right, mullion, rail } = GLASS
  const middle = (left + right) / 2
  const transom = floor + GLASS.transom
  slab(draw, left, right, floor, top, 0.005, 0.02, TINT.glass)
  const posts = [left, right - mullion, ...(compact ? [] : [middle - mullion / 2])]
  posts.forEach((x) => slab(draw, x, x + mullion, floor, top, 0, 0.08, TINT.mullion))
  const rails = [transom, ...(compact ? [] : [floor, top - rail])]
  rails.forEach((y) => slab(draw, left, right, y, y + rail, 0, 0.06, TINT.mullion))
}

export function courtDoors(draw, compact = false) {
  LEVELS.forEach((level) => {
    door(draw, level.floor, compact)
    glazing(draw, level, compact)
  })
}
