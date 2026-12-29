// Bechtel's two runs of two-storey windows. Centres and widths are in metres.
// box(u, y, depth, w, h, d, color) draws on a facade whose concrete face is at
// depth 0. Sill, transom, frame and shade sizes are estimates.

// [u, width, panes]. The +z wall on Moore Walk, u = world x.
export const mooreRun = [
  [21.72, 2.29, 2], [25.49, 2.20, 2], [29.56, 2.29, 2],
  [34.40, 3.94, 4], [38.94, 2.16, 2], [44.06, 2.16, 2],
]
// The +x courtyard wall, u = -world z, listed from north to south.
export const courtRun = [
  [312.52, 2.28, 2], [307.42, 2.28, 2], [302.14, 4.22, 4],
  [297.12, 2.19, 2], [292.01, 2.19, 2],
]

const spandrel = '#292b2d', frame = '#343537', concrete = '#b8b1a5'
const tints = ['#517383', '#315565', '#415c6b', '#374449']
const storey = 3.67, floors = [0, 1]
const sill = 0.8, high = 2.04, bar = 0.05, transom = 0.42
const foot = 0.08, head = 7.0
// The southern three court groups sit on one dark panel.
const panel = [288.1, 304.6]

const middle = j => j * storey + sill + high / 2

function glazing(box, u, w, depth, k) {
  for (const j of floors)
    box(u, middle(j), depth, w, high, 0.03, tints[(k + j) % tints.length])
}

// Uprights between panes. Compact views keep one two-storey box for each.
function dividers(box, u, w, panes, depth, compact, continuous) {
  const tall = compact || continuous
  for (let i = 1; i < panes; i++) {
    const x = u + (i / panes - 0.5) * w
    if (tall) box(x, middle(0.5), depth, bar, storey + high, 0.04, frame)
    else for (const j of floors) box(x, middle(j), depth, bar, high, 0.04, frame)
  }
}

// Edge uprights, then head, transom and sill rails fitted between them.
// The rails sit slightly behind the uprights where the two cross.
function frames(box, u, w, depth, continuous) {
  for (const s of [-1, 1]) {
    const x = u + s * (w - bar) / 2
    if (continuous) box(x, middle(0.5), depth, bar, storey + high, 0.04, frame)
    else for (const j of floors) box(x, middle(j), depth, bar, high, 0.04, frame)
  }
  for (const j of floors) {
    const base = j * storey + sill, top = base + high
    for (const y of [base + bar, top - transom, top - bar])
      box(u, y, depth - 0.005, w - 2 * bar, bar, 0.03, frame)
  }
}

export function mooreBays(box, compact = false) {
  mooreRun.forEach(([u, w, panes], k) => {
    box(u, (foot + head) / 2, 0.02, w, head - foot, 0.04, spandrel)
    glazing(box, u, w, 0.055, k)
    dividers(box, u, w, panes, 0.09, compact, false)
    if (!compact) frames(box, u, w, 0.09, false)
    for (const j of floors)
      box(u, j * storey + sill + high + 0.05, 0.19, w + 0.08, 0.1, 0.3, spandrel)
  })
}

// Concrete jambs, head and sill around one of the northern openings.
function surround(box, u, w) {
  for (const j of floors) {
    for (const s of [-1, 1])
      box(u + s * (w / 2 + 0.06), middle(j), 0.1, 0.12, high + 0.24, 0.2, concrete)
    for (const s of [-1, 1])
      box(u, middle(j) + s * (high / 2 + 0.06), 0.1, w, 0.12, 0.2, concrete)
  }
}

export function courtBays(box, compact = false) {
  const [from, to] = panel
  box((from + to) / 2, (foot + head) / 2, 0.02, to - from, head - foot, 0.04, spandrel)
  courtRun.forEach(([u, w, panes], k) => {
    const dark = u < to
    const depth = dark ? 0.055 : 0.015
    glazing(box, u, w, depth, k)
    dividers(box, u, w, panes, depth + 0.035, compact, dark)
    if (!compact) frames(box, u, w, depth + 0.035, dark)
    // The reflection keeps only the glass and divisions.
    if (!dark && !compact) surround(box, u, w)
  })
}
