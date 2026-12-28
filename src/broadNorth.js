// Broad Center's north face, east of the metal north wing. Openings, courses
// and the entrance follow three walking tours, including h0VQHSMOjwg at 138 s,
// and the LA-B23 LiDAR survey. u runs from east to west. Heights named `y` are
// world levels and stay put as the grade varies. Trim sizes are estimates.
import { engrave } from './broadLettering'
import { canopy, center, hoodRise, recess, pitch, bays, innerHead, rows } from './broadEntrance'
const ink = '#465257'

const metal = '#a7b3b7',
  panel = '#b1b6b4',
  frame = '#c3cacb',
  joint = '#8f999c'
const steel = '#b3b6b5',
  pane = '#315565',
  darkPane = '#243440'
const sides = [-1, 1]

const courses = [9.42, 14.29, 19.17],
  course = { height: 0.3, depth: 0.08 }
const reveal = 0.78
// Bottom of the walls, below any grade.
const footing = -4

// Metal wall either side of the recess, set back at the three courses.
function cladding(o, span, plane, quad, level, returns = false) {
  const top = o.h + 0.2,
    d = -course.depth
  const walls = returns
    ? [[0, span]]
    : [
        [0, recess.left],
        [recess.right, span],
      ]
  const levels = courses.map((y) => y - o.base)
  const tiers = [
    footing,
    ...levels.flatMap((v) => sides.map((s) => v + (s * course.height) / 2)),
    top,
  ]
  for (const [u, U] of walls)
    for (let i = 1; i < tiers.length; i++) {
      const v = tiers[i - 1],
        V = tiers[i],
        set = i % 2 === 0
      plane(u, v, U - u, V - v, set ? d : 0, set ? joint : metal)
      if (!set) continue
      quad(
        [
          [u, v, 0],
          [U, v, 0],
          [U, v, d],
          [u, v, d],
        ],
        metal,
      )
      quad(
        [
          [u, V, d],
          [U, V, d],
          [U, V, 0],
          [u, V, 0],
        ],
        metal,
      )
      // Close the open end against the eastern masonry.
      if (returns && u === 0) {
        quad(
          [
            [u, v, d],
            [u, v, 0],
            [u, V, 0],
            [u, V, d],
          ],
          metal,
        )
      }
      // The wing's flush wall leaves the west end of the course open.
      if (U === span)
        quad(
          [
            [U, v, d],
            [U, v, 0],
            [U, V, 0],
            [U, V, d],
          ],
          metal,
        )
    }
  const foot = Math.min(level(0), level(center), level(span))
  for (let n = Math.ceil((foot - levels[0]) / reveal); levels[0] + n * reveal < top - 0.1; n++) {
    const v = levels[0] + n * reveal
    if (levels.some((at) => Math.abs(at - v) < 0.25)) continue
    for (const [u, U] of walls) plane(u, v, U - u, 0.03, 0.012, joint)
  }
  if (returns) return
  for (let k = -bays - 1; k <= bays; k++) {
    const u = center + (k + 0.5) * pitch
    if (u > 0.1 && u < span - 0.1) plane(u - 0.025, footing, 0.05, top - footing, 0.02, frame)
  }
}

// One light: surround, raised frame, glass and sill. The last surround stops
// at the wing.
function light(u, sill, head, span, plane, box) {
  const h = head - sill,
    left = u - 0.75
  plane(left, sill - 0.16, Math.min(u + 0.75, span) - left, h + 0.32, 0.03, panel)
  box(u, sill + h / 2, 1.14, h + 0.16, 0.06, 0.08, frame)
  plane(u - 0.47, sill, 0.94, h, 0.115, pane)
  box(u, sill - 0.105, 1.14, 0.05, 0.11, 0.2, frame)
}

function windows(o, span, plane, box, level) {
  for (const s of sides)
    for (let k = 1; k <= bays; k++) {
      const u = center + s * k * pitch
      rows.forEach(([sill, head], row) => {
        // Lift a sill that the rising ground would bury.
        const foot = Math.max(sill - o.base, level(u) + 0.3)
        const top = (row === 0 && k <= 2 ? innerHead : head) - o.base
        if (top - foot > 0.5) light(u, foot, top, span, plane, box)
      })
    }
}

// Full-height recess with metal returns, a pair of glazed steel doors and
// dark lights stacked above them.
function entrance(o, plane, box, quad, level) {
  const { left, right, width, back } = recess,
    top = o.h + 0.2
  quad(
    [
      [left, footing, 0],
      [left, footing, back],
      [left, top, back],
      [left, top, 0],
    ],
    metal,
    0.83,
  )
  quad(
    [
      [right, footing, back],
      [right, footing, 0],
      [right, top, 0],
      [right, top, back],
    ],
    metal,
    0.83,
  )
  plane(left, footing, width, top - footing, back, metal)
  const foot = level(center, back + 0.4)
  for (const s of sides) {
    const u = center + s * 0.475
    box(u, foot + 1.1, 0.94, 2.2, back + 0.06, 0.08, steel)
    plane(u - 0.38, foot + 0.2, 0.76, 1.86, back + 0.115, darkPane)
    // Panic bar.
    box(u, foot + 1.02, 0.76, 0.05, back + 0.16, 0.05, frame)
  }
  const start = foot + 2.3,
    rise = o.h - 0.1 - start
  const n = Math.max(1, Math.round(rise / 1.22)),
    step = rise / n
  for (let j = 0; j < n; j++)
    plane(center - 0.945, start + j * step, 1.89, step - 0.09, back + 0.04, darkPane)
}

// Canopy with a level soffit. Straight segments form the arch of its fascia.
function entranceCanopy(b, o, plane, quad, pos) {
  const { half, front, segments } = canopy
  const under = canopy.under - o.base
  const at = (j) => {
    const t = (2 * j) / segments - 1
    return [center + t * half, hoodRise(t * half) - o.base]
  }
  for (let j = 0; j < segments; j++) {
    const [u, v] = at(j),
      [U, V] = at(j + 1)
    quad(
      [
        [u, under, front],
        [U, under, front],
        [U, V, front],
        [u, v, front],
      ],
      frame,
    )
    quad(
      [
        [u, v, front],
        [U, V, front],
        [U, V, 0],
        [u, v, 0],
      ],
      panel,
    )
    // Close the back where the recess leaves no wall behind it.
    if (Math.min(Math.abs(u - center), Math.abs(U - center)) < 0.1)
      quad(
        [
          [U, under, 0.03],
          [u, under, 0.03],
          [u, v, 0.03],
          [U, V, 0.03],
        ],
        panel,
      )
  }
  // Six fascia sheets over the eight facets of the crown.
  for (const t of [-3, -1.5, 0, 1.5, 3])
    plane(center + t - 0.01, under, 0.02, hoodRise(t) - canopy.under - 0.01, front + 0.006, joint)
  const side = canopy.side - o.base
  const u = center - half,
    U = center + half
  quad(
    [
      [u, under, 0],
      [U, under, 0],
      [U, under, front],
      [u, under, front],
    ],
    panel,
  )
  quad(
    [
      [u, under, 0],
      [u, under, front],
      [u, side, front],
      [u, side, 0],
    ],
    frame,
  )
  quad(
    [
      [U, under, front],
      [U, under, 0],
      [U, side, 0],
      [U, side, front],
    ],
    frame,
  )
  const letter = (corners) => b.quad(...corners.map(([u, v]) => pos(u, v, front + 0.02)), ink)
  engrave(
    letter,
    'BROAD CENTER FOR THE BIOLOGICAL SCIENCES',
    center - 3.05,
    6.1,
    under + 0.13,
    0.16,
  )
}

// The end walls share the reveals and course heights of the main face.
function panels(b, o, plane, pos, ground, span, returns) {
  const quad = (corners, color, m) => b.quad(...corners.map((c) => pos(...c)), color, m)
  const level = (u, s = 0.4) => {
    const [x, , z] = pos(u, 0, s)
    return ground(x, z) - o.base
  }
  cladding(o, span, plane, quad, level, returns)
  return { quad, level }
}

export function broadReturn(b, o, plane, pos, ground, span) {
  panels(b, o, plane, pos, ground, span, true)
}

// Everything on the face from u = 0 to `span`, below the coping. The caller
// draws the coping, cuts the roof back over the recess and adds collision.
export function broadNorth(b, o, plane, box, pos, ground, span) {
  const { quad, level } = panels(b, o, plane, pos, ground, span, false)
  windows(o, span, plane, box, level)
  entrance(o, plane, box, quad, level)
  entranceCanopy(b, o, plane, quad, pos)
}
