// Roof and facade levels of Downs–Lauritsen in campus metres. Heights named
// here are absolute, from LA-B23 and the 2024 aerial. Module counts, the rim
// width and the thicknesses are estimates. Shared by the drawing, flight,
// sight and rain, so keep imports light.
export const lowDeck = 12.19
export const plan = { west: 43, east: 115.56, north: 162.1, south: 177.2 }
export const rim = { width: .32, over: .04, thick: .14 }
export const riser = { west: 71, east: 96.95, north: 163.38, south: 175.95, top: 16.35 }
// Top of the drawn solar modules above the deck they stand on.
export const panelLift = .38451
export const downsPeak = riser.top + panelLift
export const solarFields = [
  { west: 49, east: 69, north: 164.5, south: 175, deck: lowDeck },
  { west: 72, east: 95, north: 164.5, south: 175, deck: riser.top },
  { west: 98, east: 114, north: 164.5, south: 175, deck: lowDeck },
]
// Glass centres of the three window rows.
export const surveyRows = [1.5, 5.6, 9.71]
const standardRows = [6.83, 11.2, 15.57]
// Underside of the upper bays above the placed base.
export const soffit = 4.365
export const pitch = 1.75
const bayTop = 12.35
// The four projecting upper fronts: extent, surveyed face, wall and windows.
export const bays = [
  { west: 49.5, east: 71.75, face: 158.05, wall: plan.north, n: 12 },
  { west: 77.5, east: 99.5, face: 158.17, wall: plan.north, n: 12 },
  { west: 49.5, east: 71.75, face: 179.34, wall: plan.south, n: 12 },
  { west: 77.5, east: 106.25, face: 179.47, wall: plan.south, n: 16 },
]
// The roof between the north bays, over the mapped centre shaft.
export const cap = { west: 71.75, east: 77.5, north: 158.64, south: plan.north, bottom: 11.95, top: bayTop }
export const bridge = { west: 31.8, east: 43.1, z: 173.7, half: 1.94, bottom: 6.54, top: 11.36 }
// A narrow mapped return beside the link. Nothing is drawn on it, so it keeps
// the coping height.
const offset = { west: 42.08, east: plan.west, north: plan.north, south: 166.42 }

// Window runs flush with a wall: the two ends and the north wall east of the
// bays. The long-side module sets their widths.
const center = (plan.north + plan.south) / 2
export const flushRuns = [
  { side: 'west', axis: 'z', wall: plan.west, out: -1, from: center - 6.125, n: 4, depth: .045 },
  { side: 'east', axis: 'z', wall: plan.east, out: 1, from: center - 6.125, n: 7, depth: .045 },
  { side: 'north', axis: 'x', wall: plan.north, out: -1, from: 100, n: 3, depth: .045 },
]
const bayRuns = bays.map(({ west, east, face, wall, n }) => ({
  axis: 'x', wall, out: Math.sign(face - wall), from: (west + east - n * pitch) / 2, n,
  depth: Math.abs(face - wall) + .04,
}))

export function grow({ west, east, north, south }, by) {
  return { west: west - by, east: east + by, north: north - by, south: south + by }
}
// Four sides that meet at the corners without overlapping.
export function border(r, width) {
  const north = r.north + width, south = r.south - width
  return [
    { ...r, south: north },
    { ...r, north: south },
    { west: r.west, east: r.west + width, north, south },
    { west: r.east - width, east: r.east, north, south },
  ]
}

// Rows are absolute once a building is placed on its grade.
export const windowRows = o => o.windowRows ?? standardRows.map(y => o.base + y)
export const mappedStub = p => p?.length > 10 ? p.slice(7, 11) : undefined

// Largest square-cornered solid inside the slightly skewed mapped shaft.
export function stubBlock(p) {
  const stub = mappedStub(p)
  if (!stub) return
  const [, west, east] = stub.map(([x]) => x).sort((a, b) => a - b)
  const [, north] = stub.map(([, z]) => z).sort((a, b) => a - b)
  if (east > west && north < plan.north) return { west, east, north, south: plan.north }
}

const between = (a, b) => [Math.min(a, b), Math.max(a, b)]
// A window run's sills and fins, from just inside its face to their tips.
function sills({ axis, wall, out, from, n, depth }, row) {
  const along = [from - .115, from + n * pitch + .115]
  const across = between(wall + out * (depth - .09), wall + out * (depth + .57))
  const [x, z] = axis === 'x' ? [along, across] : [across, along]
  return { west: x[0], east: x[1], north: z[0], south: z[1], bottom: row - .6625, top: row + .6625 }
}

// Everything that stands out over open ground, as boxes.
function projections(o) {
  const rows = windowRows(o), bottom = o.base + soffit, coping = o.base + o.h
  const list = border(grow(plan, rim.over), rim.width + 2 * rim.over)
    .map(side => ({ ...side, bottom: coping - rim.thick / 2, top: coping + rim.thick / 2 }))
  for (const { west, east, face, wall } of bays) {
    const [north, south] = between(face, wall), out = Math.sign(face - wall)
    const [lipNorth, lipSouth] = between(wall, face + out * .14)
    // Flyers keep the usual clearance over a roof, but may skim a thin ledge.
    list.push({ west, east, north, south, bottom, top: bayTop, clearance: .45, room: true },
      { west: west - .095, east: east + .095, north: lipNorth, south: lipSouth, bottom, top: bottom + .23 })
  }
  for (const run of [...bayRuns, ...flushRuns])
    for (const row of rows) list.push(sills(run, row))
  if (stubBlock(o.p)) list.push({ ...cap, clearance: .45 })
  list.push({
    west: bridge.west, east: bridge.east,
    north: bridge.z - bridge.half - .065, south: bridge.z + bridge.half + .065,
    bottom: bridge.bottom - .085, top: bridge.top + .085, room: true,
  })
  return list
}
// Built once per placed building, since flight and labels ask every frame.
const cache = new WeakMap()
function shapes(o) {
  let made = cache.get(o)
  if (!made) {
    const boxes = projections(o)
    cache.set(o, made = {
      boxes,
      sections: [...boxes, riser, ...solarFields, court].map(ring),
      heights: [...new Set(boxes.flatMap(s => [s.bottom, s.top]))],
    })
  }
  return made
}
export const downsProjections = o => shapes(o).boxes

const within = (r, x, z, pad = 0) =>
  x >= r.west - pad && x <= r.east + pad && z >= r.north - pad && z <= r.south + pad
const court = grow(plan, -rim.width - rim.over)

// Roof surface at a point. Mapped offsets that carry no roof of their own
// take the coping height.
export function downsRoof(o, x, z) {
  const solar = solarFields.find(f => within(f, x, z))
  if (solar) return solar.deck + panelLift
  if (within(riser, x, z)) return riser.top
  if (within(court, x, z)) return lowDeck
  const coping = o.base + o.h + rim.thick / 2
  if (within(grow(plan, rim.over), x, z) || within(offset, x, z)) return coping
  return downsContact(o, x, z, -Infinity, Infinity, 0) ?? coping
}

// Is this point inside a projection or just over one of its roofs?
export function downsHit(o, x, z, y) {
  const boxes = downsProjections(o)
  for (let i = 0; i < boxes.length; i++) {
    const s = boxes[i]
    if (y >= s.bottom && y < s.top + (s.clearance ?? 0) && within(s, x, z)) return true
  }
  return false
}

// Top of the highest projection crossed by a vertical interval.
export function downsContact(o, x, z, bottom, top, pad = .12) {
  const boxes = downsProjections(o)
  let cap
  for (let i = 0; i < boxes.length; i++) {
    const s = boxes[i]
    if (top > s.bottom && bottom < s.top && within(s, x, z, pad) && !(cap >= s.top)) cap = s.top
  }
  return cap
}

const ring = ({ west, east, north, south }) => [[west, north], [west, south], [east, south], [east, north]]
// Outlines a sightline has to split at, and the limits that hold them all.
export const downsSections = o => shapes(o).sections
export const downsLimits = [bridge.west - .1, 157.4, 116.25, 180.2]
// Heights a sloping sightline has to split at, so it cannot step over a band.
export const downsHeights = o => shapes(o).heights
