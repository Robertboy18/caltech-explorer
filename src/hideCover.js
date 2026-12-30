// Planting and service screens that give hide-and-seek somewhere to crouch.
// Each has a solid core that hides by itself, drawn the way the campus draws
// its own hedges and beds. The places are in hideCover.json, written and
// checked by scripts/hide-cover.mjs.
import { IcosahedronGeometry } from 'three'
import cover from './hideCover.json'

// Every family comes as a straight run (`bar`), and some as a corner (`ell`)
// or a three-sided bay. `length` runs along the piece, `depth` across it, the
// closed side at +depth and a bay or corner opening toward -depth. `thick` is
// the width of an arm.
export const families = Object.freeze({
  hedge: {
    bar: { length: [2.4, 5], depth: [0.9, 0.9], height: [1.6, 1.85] },
    ell: { length: [2.4, 3.8], depth: [2, 3], height: [1.6, 1.85], thick: 0.65 },
    bay: { length: [2.6, 3.4], depth: [2.2, 3.2], height: [1.65, 1.85], thick: 0.6 },
  },
  shrubs: {
    bar: { length: [1.9, 3.4], depth: [1.3, 1.3], height: [1.6, 1.9] },
    ell: { length: [2.6, 3.8], depth: [2.2, 3], height: [1.6, 1.9], thick: 0.85 },
    bay: { length: [3, 3.8], depth: [2.4, 3.2], height: [1.65, 1.9], thick: 0.75 },
  },
  planter: {
    bar: { length: [2.2, 4.2], depth: [1.15, 1.15], height: [1.6, 1.85] },
    ell: { length: [2.6, 3.8], depth: [2.2, 3], height: [1.6, 1.85], thick: 0.8 },
    bay: { length: [3, 3.6], depth: [2.4, 3], height: [1.65, 1.85], thick: 0.7 },
  },
  screen: {
    bar: { length: [1.9, 3.2], depth: [1, 1], height: [1.6, 1.8] },
    bay: { length: [2.6, 3.2], depth: [2, 2.8], height: [1.6, 1.8], thick: 0.1 },
  },
})

/** The solid parts of a piece, as [along, across, length, depth] about its middle. */
export function solidsOf({ kind, shape, length, depth }) {
  if (shape === 'bar') return [[0, 0, length, depth]]
  const t = families[kind][shape].thick,
    back = [0, (depth - t) / 2, length, t],
    arm = (side) => [(side * (length - t)) / 2, -t / 2, t, depth - t]
  const arms = shape === 'bay' ? [arm(-1), arm(1)] : [arm(-1)]
  // A bin enclosure keeps its bins along one side.
  const bins = kind === 'screen' ? [[-length / 2 + 0.45, -0.12, 0.8, depth - 0.45]] : []
  return [back, ...arms, ...bins]
}

const clump = new IcosahedronGeometry(1, 1),
  tuft = new IcosahedronGeometry(1, 0)
const clipped = ['#334a27', '#3a5127', '#294525', '#2e4b29']
const loose = [['#384e25', '#465f2f', '#3b5424'], ['#46602d', '#56703a', '#3f5a2c'], ['#2f4a2c', '#3c5836', '#486541']]
const core = '#2c4022'
// Warm campus masonry: brick with a darker cap, or cast stone.
const masonry = [['#b88c73', '#a55d46'], ['#c5baa6', '#d9d1c1'], ['#a99c8a', '#bdb2a1']]

// Each piece has its own sequence, so adding one moves nothing else.
function chance({ x, z }) {
  let seed = (Math.abs(Math.round(x * 131 + z * 977)) % 2147483646) + 1
  return () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646
}

// Piece coordinates: `a` along its length, `b` across it.
function frame({ x, z, yaw }, ground) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const at = (a, b) => [x + a * c + b * s, z - a * s + b * c]
  const level = (a, b) => ground(...at(a, b))
  return { at, level }
}

// The lowest and middle ground under a piece: stand on the one, measure from the other.
function footing(piece, ground) {
  const { level } = frame(piece, ground),
    w = piece.length / 2,
    d = piece.depth / 2
  const y = ground(piece.x, piece.z)
  return { y, low: Math.min(y, level(-w, -d), level(w, -d), level(-w, d), level(w, d)) - 0.1 }
}

function box(b, piece, ground, a, depth, lo, hi, w, d, colour) {
  const [x, z] = frame(piece, ground).at(a, depth)
  b.box(x, (lo + hi) / 2, z, w, hi - lo, d, colour, piece.yaw)
}

function leaves(b, piece, ground, a, depth, up, height, width) {
  const [x, z] = frame(piece, ground).at(a, depth)
  b.steps?.shrubs?.push([x, ground(x, z) + up, z, height, width])
}

// A clipped hedge: a dense core packed round with small dark heads and leaf,
// close enough that neither shows as a shape of its own.
function hedge(b, ground, piece, rnd) {
  const { length, depth, height, yaw } = piece,
    { y, low } = footing(piece, ground),
    { at } = frame(piece, ground)
  // Just short of the top: low enough for the leaves to cover its flat face.
  box(b, piece, ground, 0, 0, low, y + height - 0.1, length - 0.3, depth - 0.34, core)
  const n = Math.max(3, Math.ceil(length / 0.42)),
    across = Math.max(0, depth / 2 - 0.31)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * (length - 0.42),
      h = height * (0.99 + rnd() * 0.04)
    for (const side of [-1, 1]) {
      const [x, z] = at(a + (rnd() - 0.5) * 0.1, side * across)
      b.shape(clump, x, y + h * 0.45, z, 0.27, h * 0.51, 0.25, clipped[Math.floor(rnd() * 4)], yaw + rnd(), (rnd() - 0.5) * 0.1)
      leaves(b, piece, ground, a, side * across, -0.08, h * 0.66, 0.72 + rnd() * 0.12)
    }
    leaves(b, piece, ground, a + (rnd() - 0.5) * 0.12, 0, h * 0.38, h * 0.55, Math.min(1.1, depth * 1.05) + rnd() * 0.1)
  }
}

// A loose clump of shrubs: rounded heads of different heights and greens.
function shrubs(b, ground, piece, rnd) {
  const { length, depth, height, yaw } = piece,
    { y, low } = footing(piece, ground),
    { at } = frame(piece, ground),
    greens = loose[Math.floor(rnd() * loose.length)]
  box(b, piece, ground, 0, 0, low, y + height - 0.1, length * 0.78, Math.min(depth * 0.45, 0.6), core)
  // Keep the ends full so the solid middle never shows as a slab.
  const n = Math.max(3, Math.round(length / 0.6))
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * (length - 0.55),
      h = height * (i === 1 ? 1.03 : 0.9 + rnd() * 0.11),
      r = Math.min(0.42 + rnd() * 0.1, depth / 2 - 0.05),
      b0 = (rnd() - 0.5) * Math.max(0, depth - 1),
      [x, z] = at(a, b0)
    b.shape(clump, x, y + h * 0.48, z, r, h * 0.5, r * 0.96, greens[i % 3], rnd() * 3, (rnd() - 0.5) * 0.14)
    leaves(b, piece, ground, a, b0, h * 0.5, h * 0.48, r * 2.3)
    leaves(b, piece, ground, a + 0.12, b0 - 0.1, h * 0.22, h * 0.5, r * 2.2)
    for (const side of [-1, 1]) {
      const rise = h * (0.34 + rnd() * 0.18),
        u = a + (rnd() - 0.5) * 0.35,
        v = side * Math.max(0.05, depth / 2 - 0.34 - rnd() * 0.08)
      const [p, q] = at(u, v)
      b.shape(tuft, p, y + rise * 0.5, q, 0.3, rise * 0.6, 0.28, greens[(i + side + 3) % 3], rnd() * 3)
      leaves(b, piece, ground, u, v, -0.05, rise * 1.05, 0.68 + rnd() * 0.14)
    }
  }
  for (const end of [-1, 1]) {
    const [x, z] = at(end * (length / 2 - 0.34), 0)
    b.shape(clump, x, y + height * 0.3, z, 0.34, height * 0.4, Math.min(0.4, depth / 2 - 0.05), greens[1], yaw + end)
    leaves(b, piece, ground, end * (length / 2 - 0.38), 0, -0.05, height * 0.62, 0.78)
  }
}

// A raised bed: a low capped wall around soil and tall, dense planting.
function planter(b, ground, piece, rnd) {
  const { length, depth, height, yaw } = piece,
    { y, low } = footing(piece, ground),
    { at } = frame(piece, ground),
    [wall, cap] = masonry[Math.floor(rnd() * masonry.length)],
    rim = y + 0.46 + rnd() * 0.12,
    thick = 0.18
  for (const side of [-1, 1]) {
    box(b, piece, ground, 0, side * (depth - thick) / 2, low, rim, length, thick, wall)
    box(b, piece, ground, 0, side * (depth - thick) / 2, rim, rim + 0.07, length + 0.06, thick + 0.06, cap)
    box(b, piece, ground, side * (length - thick) / 2, 0, low, rim, thick, depth - 2 * thick, wall)
    box(b, piece, ground, side * (length - thick) / 2, 0, rim, rim + 0.07, thick + 0.06, depth - 2 * thick - 0.06, cap)
  }
  box(b, piece, ground, 0, 0, low, rim - 0.06, length - 2 * thick, depth - 2 * thick, '#5f4a35')
  box(b, piece, ground, 0, 0, y, y + height - 0.1, length - 0.42, depth * 0.36, core)
  const greens = loose[Math.floor(rnd() * loose.length)],
    top = y + height,
    n = Math.max(3, Math.round(length / 0.55))
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * (length - 0.55),
      h = top - rim - 0.02 - rnd() * 0.12,
      r = 0.3 + rnd() * 0.08,
      [x, z] = at(a, (rnd() - 0.5) * 0.12)
    b.shape(clump, x, rim + h * 0.48, z, r, h * 0.5, Math.min(r, depth / 2 - 0.16), greens[i % 3], rnd() * 3, (rnd() - 0.5) * 0.18)
    const up = rim - ground(x, z) - 0.08
    for (const side of [-1, 1])
      leaves(b, piece, ground, a + (rnd() - 0.5) * 0.2, side * 0.13, up, h * (0.68 + rnd() * 0.2), 0.7 + rnd() * 0.12)
    leaves(b, piece, ground, a, 0, up + h * 0.46, h * 0.55, 0.82 + rnd() * 0.1)
    // A little low growth spills toward the coping.
    const [p, q] = at(a + 0.2, (rnd() < 0.5 ? -1 : 1) * (depth / 2 - thick - 0.1))
    b.shape(tuft, p, rim, q, 0.2, 0.17, 0.16, greens[(i + 1) % 3], yaw + rnd())
  }
}

// Boards, their shadow tone, and the panel behind them: timber, grey, sage.
const slats = [['#a89078', '#978068', '#85705c'], ['#a5a299', '#949188', '#83817a'], ['#8d9882', '#7f8a75', '#727c69']]
const lids = ['#2076a3', '#524c4b', '#71a241']

// A slatted enclosure for wheeled bins, open at the back. The shallow one is
// all bins; the deep one keeps them along one side with room beside them.
function screen(b, ground, piece, rnd) {
  const { length, depth, height, shape } = piece,
    { y, low } = footing(piece, ground),
    [pale, shade, back] = slats[Math.floor(rnd() * slats.length)],
    top = y + height,
    front = depth / 2 - 0.06
  box(b, piece, ground, 0, front - 0.02, low, top - 0.03, length, 0.05, back)
  for (const end of [-1, 1]) box(b, piece, ground, end * (length / 2 - 0.035), 0, low, top - 0.05, 0.05, depth - 0.1, back)
  const n = Math.round(length / 0.14),
    pitch = length / n
  for (let i = 0; i < n; i++)
    box(b, piece, ground, (i + 0.5) * pitch - length / 2, front + 0.025, y + 0.09, top - 0.06, pitch - 0.025, 0.035, i % 3 ? pale : shade)
  const m = Math.round((depth - 0.1) / 0.15),
    step = (depth - 0.1) / m
  for (const end of [-1, 1])
    for (let i = 0; i < m; i++)
      box(b, piece, ground, end * (length / 2), (i + 0.5) * step - depth / 2, y + 0.09, top - 0.07, 0.035, step - 0.025, i % 2 ? pale : shade)
  for (const a of [-length / 2, 0, length / 2])
    box(b, piece, ground, a, front + 0.02, low, top + 0.03, 0.09, 0.09, back)
  for (const end of [-1, 1]) box(b, piece, ground, end * (length / 2), -depth / 2 + 0.05, low, top + 0.01, 0.09, 0.09, back)
  box(b, piece, ground, 0, front + 0.02, top - 0.03, top + 0.02, length + 0.08, 0.11, shade)
  const deep = shape === 'bay',
    bins = deep ? Math.floor((depth - 0.4) / 0.72) : Math.floor((length - 0.2) / 0.78),
    first = Math.floor(rnd() * 3)
  for (let i = 0; i < bins; i++) {
    const h = 1.02 + rnd() * 0.1,
      shift = (i - (bins - 1) / 2) * (deep ? 0.74 : 0.8) + (rnd() - 0.5) * 0.04
    // Across the back of a shallow screen, or down one side of a deep one.
    const at = (u, v) => (deep ? [-length / 2 + 0.45 - v, shift - 0.12 + u] : [shift + u, -0.1 + v])
    const part = (u, v, lo, hi, w, d, colour) => box(b, piece, ground, ...at(u, v), lo, hi, deep ? d : w, deep ? w : d, colour)
    part(0, 0, y + 0.06, y + h, 0.62, 0.66, '#45454a')
    part(0, 0, y + h, y + h + 0.07, 0.66, 0.7, lids[(i + first) % 3])
    part(0, -0.36, y + h - 0.08, y + h - 0.03, 0.5, 0.05, '#2b2b2e')
    for (const wheel of [-0.26, 0.26]) part(wheel, -0.28, y - 0.02, y + 0.14, 0.07, 0.16, '#1d1d1f')
  }
}

const planting = { hedge, shrubs, planter }

export function hideCover(b, ground, pieces = cover.pieces) {
  for (const piece of pieces) {
    const { y, low } = footing(piece, ground),
      { at } = frame(piece, ground),
      rnd = chance(piece)
    const parts = solidsOf(piece)
    if (piece.kind === 'screen') screen(b, ground, piece, rnd)
    // A corner or bay is planted arm by arm, each turned along its length.
    else
      for (const [a, c, w, d] of parts) {
        const [x, z] = at(a, c),
          upright = d > w
        planting[piece.kind](b, ground, {
          ...piece, x, z, yaw: piece.yaw + (upright ? Math.PI / 2 : 0), length: upright ? d : w, depth: upright ? w : d,
        }, rnd)
      }
    for (const [a, c, w, d] of parts) b.contacts?.box(...at(a, c), w, d, piece.yaw, low, y + piece.height)
  }
}
