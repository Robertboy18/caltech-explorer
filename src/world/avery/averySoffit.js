// The upper gallery in Avery's eight-sided room, seen from the floor below.
// Two matching runs cover NW, N, NE and SW, S, SE. The hearth at W and the
// courtside glazing at E stay clear. North is negative z.
const TURN = Math.PI / 4
const SLOPE = Math.tan(TURN / 2)
const MITRE = Math.cos(TURN / 2)

const CREAM = '#efe6d2'
const RIB = '#e3d7bf'
const WARM = '#b98350'
const STEEL = '#2c2a29'
const GLOW = '#ffdca6'

const REACH = 1.04
const UNDERSIDE = 3.05
// Neighboring sides overlap at each joint. Raise the angled soffits by 1 cm
// and drop their thin trim by 4 mm so the overlaps never share a face.
const RELIEF = 0.01
const TRIM_RELIEF = 0.004

const OVERHANG = 0.04
const RAIL_INSET = 0.07
const RAILS = [
  { y: 4.58, w: 0.04, h: 0.04 },
  { y: 4.23, w: 0.022, h: 0.022 },
  { y: 3.88, w: 0.022, h: 0.022 },
]
const PITCH = 0.19
const POST = 0.055
const RIB_AT = 0.75
const LIGHT_PITCH = 0.5

// Local u runs along a side and v points out toward its wall, as in k.fixture.
function frame(k, cx, cz, yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const part = (draw) => (u, y, v, w, h, d, color, finish) =>
    draw(cx + u * c + v * s, y, cz - u * s + v * c, w, h, d, color, finish, yaw)
  const box = part(k.box)
  return {
    box,
    drum: part(k.drum),
    span: ([u0, u1], [y0, y1], [v0, v1], color, finish) =>
      box(
        (u0 + u1) / 2,
        (y0 + y1) / 2,
        (v0 + v1) / 2,
        Math.abs(u1 - u0),
        y1 - y0,
        v1 - v0,
        color,
        finish,
      ),
  }
}

function post(at, u, v) {
  at.box(u, 4.0425, v, POST, 1.075, POST, STEEL, 'metal')
}

function picket(at, u, v) {
  at.drum(u, 4.0425, v, 0.018, 1.065, 0.018, STEEL, 'metal')
}

// A strip reaching the outer corner of a joint covers the whole mitre and
// stays inside the octagon. An open end stops at the given distance instead.
function reach(turn, outer, open) {
  const joint = outer * SLOPE
  return turn ? [-turn * joint, turn * open] : [-joint, joint]
}

function plinth(at, turn, r, inner, end) {
  const lift = turn ? RELIEF : 0,
    drop = turn ? TRIM_RELIEF : 0
  const face = inner + OVERHANG
  at.span(
    reach(turn, r, end - OVERHANG),
    [UNDERSIDE + lift, 3.49 + lift],
    [face, r],
    CREAM,
    'matte',
  )
  at.span(
    reach(turn, face + 0.03, end - 0.034),
    [3.09 - drop, 3.12 - drop],
    [face - 0.01, face + 0.03],
    WARM,
    'wood',
  )
  at.span(
    reach(turn, inner + 0.14, end - 0.004),
    [3.47 - drop, 3.53 - drop],
    [inner, inner + 0.14],
    CREAM,
    'matte',
  )
  if (!turn) return
  // Carry the trim and lip around the open end to the wall.
  const back = 2 * TRIM_RELIEF
  at.span(
    [turn * (end - 0.07), turn * (end - 0.03)],
    [3.09 - back, 3.12 - back],
    [face - 0.005, r - 0.01],
    WARM,
    'wood',
  )
  at.span(
    [turn * (end - 0.14), turn * end],
    [3.47 - back, 3.53 - back],
    [inner + 0.005, r - 0.01],
    CREAM,
    'matte',
  )
}

function railing(at, turn, r, inner, end) {
  const v = inner + RAIL_INSET,
    open = end - RAIL_INSET,
    drop = turn ? TRIM_RELIEF : 0
  for (const { y, w, h } of RAILS)
    at.span(
      reach(turn, v + w / 2, open + w / 2 - 0.004),
      [y - drop - h / 2, y - drop + h / 2],
      [v - w / 2, v + w / 2],
      STEEL,
      'metal',
    )
  const [from, to] = reach(turn, v, open)
  const count = Math.round(Math.abs(to - from) / PITCH)
  for (let i = 1; i < count; i++) {
    const u = from + ((to - from) * i) / count
    if (i === Math.ceil(count / 2)) post(at, u, v)
    else picket(at, u, v)
  }
  if (turn) railingReturn(at, turn * open, v, r)
}

// Close the open end between its corner post and the wall.
function railingReturn(at, u, v, r) {
  const wall = r - 0.04,
    drop = 2 * TRIM_RELIEF
  for (const { y, w, h } of RAILS)
    at.span(
      [u - w / 2, u + w / 2],
      [y - drop - h / 2, y - drop + h / 2],
      [v - w / 2 + 0.004, r - 0.01],
      STEEL,
      'metal',
    )
  post(at, u, v)
  post(at, u, wall)
  const count = Math.round((wall - v) / PITCH)
  for (let i = 1; i < count; i++) picket(at, u, v + ((wall - v) * i) / count)
}

function underside(at, turn, r, inner) {
  const y = UNDERSIDE + (turn ? RELIEF : 0)
  const middle = (inner + OVERHANG + r) / 2
  for (const u of [-RIB_AT, RIB_AT])
    at.span([u - 0.035, u + 0.035], [y - 0.04, y + 0.02], [inner + 0.06, r - 0.04], RIB, 'matte')
  if (!turn) grille(at, y, middle)
  for (let i = -2; i <= 2; i++) {
    const u = i * LIGHT_PITCH
    // The grille takes the center panel on N and S.
    if (!turn && Math.abs(u) < RIB_AT) continue
    at.drum(u, y + 0.007, middle, 0.09, 0.026, 0.09, RIB, 'matte')
    at.drum(u, y + 0.0005, middle, 0.058, 0.019, 0.058, GLOW, 'light')
  }
}

function grille(at, y, v) {
  at.span([-0.6, 0.6], [y - 0.006, y + 0.02], [v - 0.075, v + 0.075], RIB, 'matte')
  at.span([-0.59, 0.59], [y - 0.009, y + 0.015], [v - 0.055, v + 0.055], '#171615', 'metal')
  for (const offset of [-0.036, -0.012, 0.012, 0.036])
    at.span(
      [-0.58, 0.58],
      [y - 0.014, y + 0.01],
      [v + offset - 0.005, v + offset + 0.005],
      '#55504a',
      'metal',
    )
}

// A post and a rib follow the line where two sides meet.
function joint(at, r, inner) {
  post(at, 0, (inner + RAIL_INSET) / MITRE)
  at.span(
    [-0.045, 0.045],
    [UNDERSIDE - 0.04, UNDERSIDE + 0.03],
    [(inner + 0.06) / MITRE, (r - 0.04) / MITRE],
    RIB,
    'matte',
  )
}

// Geometry only. r is the distance from the center to the middle of a wall.
export function averySoffit(k, cx, cz, r) {
  const inner = r - REACH
  // Stop 3 cm before the corner line of the W and E sides.
  const end = inner * SLOPE - 0.03
  for (const middle of [Math.PI, 0]) {
    for (const turn of [-1, 0, 1]) {
      const at = frame(k, cx, cz, middle + turn * TURN)
      plinth(at, turn, r, inner, end)
      railing(at, turn, r, inner, end)
      underside(at, turn, r, inner)
    }
    for (const turn of [-0.5, 0.5]) joint(frame(k, cx, cz, middle + turn * TURN), r, inner)
  }
}
