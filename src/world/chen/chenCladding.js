// The two faces of the northwest wing which the Wilson and Del Mar corner
// sees. Kryy4JoY2iQ at 1-25 s shows jointed red-brown panels with narrow
// windows on Wilson, staggered fins over a pale backing on Del Mar, a
// limestone base and young staked trees. Every width, joint height, window
// position and tree spot here is an estimate read from that walk.

// Metres from the northwest corner, south along the Wilson face.
export const westBays = [
  ['panel', 3], ['window', 1.4], ['panel', 2.5], ['window', 0.55],
  ['panel', 2], ['window', 1.2], ['panel', 0.8], ['window', 2.3],
  ['panel', 0.9], ['window', 3.45], ['panel', 1], ['window', 3.45],
  ['panel', 0.9], ['window', 4.6], ['panel', 0.8], ['window', 4.6],
  ['panel', 0.9], ['window', 2.3], ['panel', 0.83],
]
// Metres from the east end of the Del Mar face to its tall open window.
export const northBay = [3, 8]

const ink = '#333738',
  stone = '#d8cbb7',
  stoneJoint = '#b2a692',
  pale = '#d9d4c8',
  cream = '#e3dccb',
  glass = '#4e7783',
  lowGlass = '#466875',
  darkGlass = '#344454'
// The sheets weather to a muted mahogany, and the fins read darker.
const copper = ['#7c534c', '#6f4943', '#855142'],
  bronze = '#6f4943'
// A floor line and the small panes either side of it.
const lines = [5.06, 6, 9.2, 10.17, 11.11, 14.31, 15.2]
const [sill] = lines,
  head = lines.at(-1),
  middle = (sill + head) / 2,
  rise = head - sill
// The ground floor stands back under the upper floors.
const recess = -1.52,
  soffit = 4.57,
  below = -0.33

// Tall sheets alternate with short ones, and neighbours step their joints.
function panels({ box }, left, width) {
  const n = Math.max(1, Math.round(width / 1.05)),
    w = width / n
  for (let i = 0; i < n; i++) {
    const u = left + (i + 0.5) * w
    const k = Math.abs(Math.round(u))
    const step = [0, 0.14, -0.11][k % 3]
    const rows = [sill, 6 + step, 9.2 + step, 11.11 + step, 14.31 + step, head]
    for (let j = 1; j < rows.length; j++)
      box(u, (rows[j - 1] + rows[j]) / 2, 0.05, w - 0.025, rows[j] - rows[j - 1] - 0.025, 0.1, copper[k % 3])
  }
}

function windows({ box }, left, width) {
  const mid = left + width / 2,
    n = Math.max(1, Math.round(width / 1.15))
  for (let i = 1; i < lines.length; i++) {
    const h = lines[i] - lines[i - 1]
    box(mid, lines[i] - h / 2, 0.03, width, h, 0.04, h > 2 ? glass : lowGlass)
  }
  for (const v of lines.slice(1, -1)) box(mid, v, 0.07, width, 0.055, 0.06, ink)
  for (let i = 0; i <= n; i++)
    box(left + (i * width) / n, middle, 0.08, 0.055, rise, 0.09, ink)
  // The wide glass farther south carries one thin coloured fin.
  if (width > 3) box(left + width / n, middle, 0.18, 0.08, rise, 0.3, '#a56550')
}

function limestone({ box }, left, right) {
  const mid = (left + right) / 2,
    w = right - left
  box(mid, (soffit + below) / 2, recess, w, soffit - below, 0.12, stone)
  for (let v = 0.65; v < soffit - 0.2; v += 0.92)
    box(mid, v, recess + 0.065, w, 0.018, 0.012, stoneJoint)
}

export function westFace(f, len) {
  let left = -len / 2
  for (const [kind, width] of westBays) {
    ;(kind === 'panel' ? panels : windows)(f, left, width)
    left += width
  }
  // The limestone base turns the corner for a few metres, then dark glass.
  const turn = -len / 2 - recess - 0.06,
    end = -len / 2 + 6.5,
    w = len / 2 - end
  limestone(f, turn, end)
  f.box(end + w / 2, (soffit + below) / 2, recess - 0.03, w, soffit - below, 0.06, darkGlass)
  for (let u = end; u < len / 2; u += 1.54)
    f.box(u, (soffit + below) / 2, recess + 0.04, 0.076, soffit - below, 0.1, ink)
  f.box(end + w / 2, 3.29, recess + 0.09, w, 0.068, 0.14, ink)
}

// On this face u runs west, so the east end is at -len / 2.
export function northFace(b, { box, pt }, len, yaw) {
  const from = -len / 2 + northBay[0],
    to = -len / 2 + northBay[1]
  // A fin keeps its shape at range. Test stand-ins only draw boxes.
  const fin = (b.beam ?? b.box).bind(b)
  box(0, middle, 0.02, len, rise, 0.04, pale)
  box(0, 10.17, 0.08, len, 0.22, 0.1, cream)
  // A window strip behind every third fin leaves the pale backing on show.
  const n = Math.round(len / 1.03),
    w = len / n
  for (let i = 0; i < n; i++) {
    const u = -len / 2 + (i + 0.5) * w
    const open = u > from - 0.25 && u < to + 0.25
    if (i % 3 === 1 && !open)
      box(u + 0.3, middle, 0.05, 0.62, rise - 0.2, 0.03, i % 2 ? lowGlass : glass)
    // Neighbouring fins start at uneven heights.
    for (let h = sill - 3.5 + [0, 2.3, 1.15, 0.55, 1.75][i % 5]; h < head; h += 3.5) {
      const low = Math.max(h, sill + 0.04),
        high = Math.min(h + 3.1, head - 0.05, open ? 6.5 : head)
      if (high - low < 0.7) continue
      fin(...pt(u, (low + high) / 2, 0.44), 0.32, high - low, 0.1, bronze, yaw + 0.3)
      for (const v of [low + 0.2, high - 0.2]) box(u, v, 0.22, 0.08, 0.08, 0.38, cream)
    }
  }
  // The tall window in a projecting frame, over its row of short fins.
  const mid = (from + to) / 2,
    width = to - from,
    foot = 6.6,
    top = 14.85
  box(mid, (foot + top) / 2, 0.05, width, top - foot, 0.05, glass)
  for (let i = 1; i < 4; i++)
    box(from + (i * width) / 4, (foot + top) / 2, 0.09, 0.055, top - foot, 0.06, ink)
  for (const v of [7.6, 9.2, 10.17, 11.11, 12.7]) box(mid, v, 0.09, width, 0.055, 0.06, ink)
  for (const u of [from, to]) box(u, (foot + top) / 2, 0.3, 0.16, top - foot + 0.16, 0.56, cream)
  for (const v of [foot, top]) box(mid, v, 0.3, width + 0.16, 0.16, 0.56, cream)
  // The base stops short of the corner, where the Wilson side takes over.
  limestone({ box }, -len / 2, len / 2 + recess + 0.06)
  const window = -len / 2 + 4.2
  box(window, 2.2, recess + 0.08, 2.7, 2.4, 0.06, '#888d8c')
  box(window - 0.35, 1.75, recess + 0.13, 1.7, 1.25, 0.05, darkGlass)
}

// Young staked trees in the bed along Wilson. x, z, height, crown spread.
const saplings = [
  [-217.3, -341.3, 7.8, 0.45],
  [-217.35, -333.4, 7.2, 0.45],
]
// Lighter, yellower leaves and reddish stems than the campus shade trees.
export function chenCanopy(x, z) {
  if (saplings.some(([u, v]) => u === x && v === z))
    return { width: 1, height: 1, offset: 0, bark: [1.7, 1.2, 1], leaf: [1.75, 1.85, 1.05] }
}

export function chenTrees(trees, shade) {
  for (const [x, z, h, spread] of saplings) {
    trees.push([x, z, 3, h, 0, 0, false, spread])
    shade(x, z, h * spread * 0.45, '#34291387', '#3429132c')
  }
}

export function stakes(b, ground) {
  b.fine?.(() => {
    for (const [x, z] of saplings) {
      const y = ground(x, z)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5
        b.cyl(x + 0.42 * Math.cos(a), y + 1.05, z + 0.42 * Math.sin(a), 0.035, 2.2, '#a98a62')
      }
    }
  })
}
