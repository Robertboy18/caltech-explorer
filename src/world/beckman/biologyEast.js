// East steps at Behavioral Biology (#076), on path polygon 1370 between beds
// 491 and 492. The film and B23 give the opening (x -39.18 to -42.43, z -59.22
// to -57.08) and both levels. The going, rail sections and heights are estimates.
export const biologyEastSteps = {
  foot: -40.57,
  head: -42.42,
  z: -58.15,
  width: 2.14,
  low: 1.47,
  high: 2.12,
  count: 6,
}

const concrete = '#c5bfb5',
  black = '#151515'
// Centreline heights above the nosings, and the square bar section.
const handrail = 0.9,
  midRail = 0.48,
  bar = 0.045
const uprights = 4,
  postRadius = 0.02

// Shape the bank at the existing metre grid posts. The western return
// stays under the level slab, with an eased join into the flanking beds.
export function biologyGrade(x, z, h) {
  const edge = Math.min(x + 46, -39 - x, (z + 64) / 4, (-52 - z) / 4)
  const t = Math.min(1, Math.max(0, edge))
  const level =
    x <= -43
      ? 2.092
      : x <= -42
        ? 2.092 - 0.186 * (x + 43)
        : x <= -41
          ? 1.906 - 0.383 * (x + 42)
          : 1.523 - 0.053 * (x + 41)
  return h + t * t * (3 - 2 * t) * (level - h)
}

export function biologyLanding(b) {
  const { head, high, width, z } = biologyEastSteps
  b.tread(head - 0.34, high - 0.1, z, 0.68, 0.2, width, concrete)
}

// The flight climbs west. `ground` only sets the depth of the footings, as the
// finished levels are fixed. Keep the graded terrain below every tread.
export function biologyEast(b, ground) {
  const { foot, head, z, width, low, high, count } = biologyEastSteps
  const run = foot - head,
    going = run / count,
    riser = (high - low) / count,
    pitch = (high - low) / run
  const top = (i) => low + (i + 1) * riser

  // The rails end with the treads, leaving 1.39 m of paving before the lane.
  b.steps.flight(foot, z, -1, 0, run, width, true, { pave: false })

  for (let i = 0; i < count; i++) {
    const east = foot - i * going
    const levels = [east, east - going].flatMap((x) =>
      [-width / 2, 0, width / 2].map((v) => ground(x, z + v)),
    )
    const bottom = Math.min(low, ...levels) - 0.11
    b.tread(east - going / 2, (top(i) + bottom) / 2, z, going, top(i) - bottom, width, concrete)
  }

  // Offset used by the contact line in stepIndex.flight.
  const offset = width / 2 - 0.065
  const nosing = (along) => low + riser + pitch * along
  const angle = Math.atan(pitch)
  // Trim the sloping bars so their square ends stay over the flight.
  const length = run / Math.cos(angle) - bar * pitch
  for (const side of [-1, 1]) {
    const c = z + side * offset
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * going
      b.steps.solids.box(foot - along, c, going, bar, 0, low - 0.1, nosing(along) + handrail)
    }
    for (const height of [handrail, midRail])
      b.box(foot - run / 2, nosing(run / 2) + height, c, length, bar, bar, black, 0, -angle)
    // Equal spacing from the first tread's centre to the last also keeps
    // the inner posts clear of the risers.
    for (let i = 0; i < uprights; i++) {
      const along = going / 2 + (i * (run - going)) / (uprights - 1)
      const base = top(Math.floor(along / going)) - 0.03,
        crest = nosing(along) + handrail
      b.cyl(foot - along, (base + crest) / 2, c, postRadius, crest - base, black)
    }
  }
}
