// Page's west wall, from the C21 film. Positions are campus z. Widths and
// the number of openings in the screen are estimates.
const start = 38.66,
  end = 58.88
const screen = { z: 40.55, width: 0.52, bottom: 0.46, top: 5.2, tiers: 12 }
const pipeZ = 50.25

const recess = '#292e31',
  pale = '#e2ded1',
  pipe = '#3b3a38'

export function pageWestWall(o, edge, len, pos) {
  return (
    o.code === '053' &&
    edge === 7 &&
    Math.abs(len - (end - start)) < 0.1 &&
    Math.abs(pos(0, 0, 0)[2] - start) < 0.1 &&
    Math.abs(pos(len, 0, 0)[2] - end) < 0.1
  )
}

// The screen takes the first of five bays and the last is plain wall.
export function pageWestWindow(k, upper) {
  if (k === 0 || k === 4) return undefined
  return k === 3 ? { width: 1.12, cooler: false } : { width: 2.26, cooler: upper }
}

export function pageScreen(o, panel, box, pos, ground, b) {
  const u = screen.z - start,
    bottom = screen.bottom - o.base
  const height = screen.top - screen.bottom,
    tier = height / screen.tiers
  panel(u, bottom, screen.width, height, 0.045, recess)
  panel(u, bottom + 0.03, screen.width - 0.06, height - 0.06, 0.07, pale)
  // Two shadow pockets stay legible at a distance. The close view adds
  // the sloping ring in each block, seen obliquely at 397 s.
  for (let i = 0; i < screen.tiers; i++) {
    const y = bottom + (i + 0.5) * tier
    for (const side of [-1, 1]) panel(u + side * 0.104, y - 0.141, 0.179, 0.282, 0.095, recess)
  }
  b.fine?.(() => {
    for (let i = 0; i < screen.tiers; i++) {
      const y = bottom + (i + 0.5) * tier
      const point = (k, r, d) => {
        const a = ((k % 8) * Math.PI) / 4
        return pos(u + r * Math.cos(a), y + r * Math.sin(a), d)
      }
      for (let j = 0; j < 8; j++)
        b.quad(
          point(j, 0.176, 0.114),
          point(j + 1, 0.176, 0.114),
          point(j + 1, 0.123, 0.15),
          point(j, 0.123, 0.15),
          pale,
        )
    }
  })
  // Clear the base course, then step out past the trim to the eave.
  const p = pipeZ - start,
    [x, , z] = pos(p, 0, 0.29)
  const foot = ground(x, z) - o.base + 0.04,
    bend = o.h - 0.84
  box(p, (foot + bend) / 2, 0.08, bend - foot, 0.29, 0.08, pipe)
  box(p, bend, 0.08, 0.08, 0.455, 0.41, pipe)
  box(p, (bend + o.h) / 2, 0.08, o.h - bend, 0.62, 0.08, pipe)
}
