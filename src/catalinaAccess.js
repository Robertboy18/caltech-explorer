import { wingPoint, levelHeight, galleryWidth, wallDepth } from './catalinaPlan'

// Walkway ends and stair locations follow the Housing plan, checked against
// Facilities paths and B23 landing heights. Widths and tread runs are estimates.
export const stairLane = 1.32
export const stairRun = 2.32
export const stairDepth = stairRun + 1.32
export const treadCount = 8
export const tread = stairRun / treadCount
const half = galleryWidth / 2
export const catSteps = Symbol('Catalina treads')

export function levelAt(d, u) {
  return d.base + d.grade * u
}

function span([x, z], [X, Z], base, top, label, host) {
  const length = Math.hypot(X - x, Z - z),
    c = (X - x) / length,
    s = (Z - z) / length
  return {
    x,
    z,
    c,
    s,
    angle: Math.atan2(-s, c),
    length,
    base,
    grade: (top - base) / length,
    label,
    host,
    openings: [],
    left: false,
    right: false,
  }
}

// A landing has two end gates and two long edges. Use the same gates for
// slats, contact bars and the narrow passage between two sloping bridges.
function opening(d, side, u, width) {
  if (side === 'left' || side === 'right') {
    d[side] = true
    return wingPoint(d, side === 'left' ? 0 : d.length, 0)
  }
  d.openings.push({ side, u, width })
  return wingPoint(d, u, side * half)
}

export function accessPlan(buildings, ground) {
  const galleries = [],
    links = [],
    towers = []
  const row = new Map()
  for (const o of buildings) {
    const w = o.catalina
    if (!w?.bays) continue
    const at = (u) => wingPoint(w, u, wallDepth + half)
    const d = span(at(0), at(w.length), o.base, o.base, String(w.address), o)
    galleries.push(d)
    row.set(w.join === -1 ? '120s' : w.cat, d)
  }
  // Work with complete complexes only. Smaller renders (such as a building
  // inspection) still get the upper walks, with every outside edge closed.
  if (row.size !== 19) return { galleries, links, towers }
  function stair(d, u, side = 1) {
    const [x, z] = opening(d, side, u, 2 * stairLane)
    const t = {
      x,
      z,
      c: d.c * side,
      s: d.s * side,
      angle: Math.atan2(-d.s * side, d.c * side),
      base: levelAt(d, u),
      slope: d.grade * side,
      label: d.label,
      host: d.host,
    }
    t.foot = ground(...wingPoint(t, -stairLane / 2, -0.18))
    towers.push(t)
  }
  function turn(id, dir, length = 3.04) {
    const d = row.get(id)
    const a = opening(d, dir < 0 ? 'left' : 'right')
    const b = wingPoint(d, dir < 0 ? -length : d.length + length, 0)
    const e = span(a, b, d.base, d.base, d.label + (dir < 0 ? ' L' : ' R'), d.host)
    e.left = true
    links.push(e)
    return e
  }
  function endStair(id, dir) {
    const e = turn(id, dir)
    stair(e, e.length / 2, -dir)
  }
  // Extend the gallery end to the opposite walkway. Project onto the
  // receiving face to keep the junction square despite slight GIS skew.
  function bridge(d, dir, target, side = 1) {
    const a = opening(d, dir < 0 ? 'left' : 'right')
    const other = row.get(target)
    const u = (a[0] - other.x) * other.c + (a[1] - other.z) * other.s
    const b = opening(other, side, u, galleryWidth)
    const e = span(a, b, d.base, levelAt(other, u), d.label + '–' + other.label, d.host)
    e.left = e.right = true
    links.push(e)
    return e
  }
  function onLink(id, dir, target, side) {
    const d = bridge(row.get(id), dir, target)
    stair(d, d.length / 2, side)
  }
  // South. 434 faces 430 at one end and 438 at the other.
  bridge(row.get(100), -1, 101)
  onLink(105, -1, 100, 1)
  bridge(row.get(105), 1, 104)
  stair(row.get(104), 5.87)
  onLink(104, 1, 103, -1)
  stair(row.get(101), 9.26)
  stair(row.get(102), 18.2)
  // Central. The short returns at the gallery ends turn back along the
  // timber walls, instead of occupying one of the apartment entrances.
  onLink(107, 1, 108, -1)
  for (const id of [109, 110, 112, 113]) for (const dir of [-1, 1]) endStair(id, dir)
  // North. The stepped frontage of 1028 is one continuous walkway.
  onLink(114, 1, 115, -1)
  onLink('120s', 1, 114, -1)
  onLink(120, -1, 119, 1)
  // The view from 1024 shows a continuous rail and open ground below.
  bridge(row.get(119), -1, 118)
  // At 1032 the B23 return at z=-302.9 is two full floors high.
  // Half levels at z=-299.3 show that the stairs face due south, despite
  // the diagonal building. Cut the west end of the landing to fit.
  const host = row.get(117),
    run = galleryWidth / -host.s
  const [x, z] = opening(host, 1, 20 + run / 2, run).map(
    (coord, i) => coord - ((i === 0 ? host.c : host.s) * run) / 2,
  )
  const pad = span(
    [x, z - half],
    [-337.37, z - half],
    host.base,
    host.base,
    host.label + ' landing',
    host.host,
  )
  pad.left = true
  pad.skew = host.c * run
  links.push(pad)
  stair(pad, -338.87 - x)
  stair(row.get(118), row.get(118).length / 4)
  const e = turn(120, 1, galleryWidth)
  const other = row.get('120s')
  const a = opening(e, -1, half, galleryWidth)
  const b = opening(other, 1, half, galleryWidth)
  const corner = span(a, b, e.base, other.base, '1028 corner', e.host)
  corner.left = corner.right = true
  links.push(corner)
  return { galleries, links, towers }
}

export function stairStart(t, level, side) {
  if (side < 0 && level === 0) return t.foot
  const floor = side === 1 ? level + 1 : level
  return t.base + floor * levelHeight + (t.slope * side * stairLane) / 2
}

export function stairTop(t, level, side, index) {
  const halfFloor = t.base + (level + 0.5) * levelHeight
  const start = stairStart(t, level, side)
  // Both flights end on a common intermediate landing. The bottom risers
  // compensate for the few centimetres' change in grade at each entrance.
  return start + ((halfFloor - start) * (side < 0 ? index + 1 : index)) / treadCount
}

function stairFloor(t, u, v, previous) {
  if (v < 0) {
    if (previous !== undefined && Math.abs(previous - t.foot) > 0.28) return undefined
    if (u > -0.282 || u < 0.282 - stairLane) return undefined
    return t.foot
  }
  if (Math.abs(u) > stairLane - 0.246 || v > stairDepth - 0.252) return null
  if (v < stairRun && Math.abs(u) < 0.311) return null
  const lane = u < 0 ? -1 : 1,
    i = Math.floor(v / tread)
  for (let level = 0; level < 2; level++) {
    const floor = v >= stairRun ? t.base + (level + 0.5) * levelHeight : stairTop(t, level, lane, i)
    if (Math.abs(floor - (previous ?? t.foot)) < 0.32) return floor
  }
  // The high end of a returning flight can have a clear path below.
  // Its tread contacts stop a bike or pedestrian as clearance runs out.
  return previous === undefined ? undefined : null
}

export function inCatalina(x, z) {
  return x > -362 && x < -310 && z > -346 && z < -68
}

// A single highest-floor field would put riders and pedestrians on the
// upper storey. Only use these layers for walking, with continuity from
// the last supported height. Keep contacts for guards and posts at all levels.
export function catalinaWalk(plan, x, z, previous, contacts) {
  if (!plan || !inCatalina(x, z)) return undefined
  function clear(y) {
    return contacts.hits(x, z, 0.22, y + 0.108, y + 1.86, catSteps) ? null : y
  }
  for (const t of plan.towers) {
    if (Math.abs(t.x - x) > 4.2 || Math.abs(t.z - z) > 4.2) continue
    const u = (x - t.x) * t.c + (z - t.z) * t.s,
      v = (z - t.z) * t.c - (x - t.x) * t.s
    if (v < -0.34 || v > stairDepth || Math.abs(u) > stairLane) continue
    const h = stairFloor(t, u, v, previous)
    if (h === null) return null
    if (h !== undefined) return clear(h)
  }
  if (previous === undefined) return undefined
  for (const spans of [plan.links, plan.galleries]) {
    for (const d of spans) {
      const v = (z - d.z) * d.c - (x - d.x) * d.s
      if (Math.abs(v) > half + 0.047) continue
      const u = (x - d.x) * d.c + (z - d.z) * d.s
      const start = d.skew ? (d.skew * (half - v)) / galleryWidth : 0
      if (u < start - 0.047 || u > d.length + 0.047) continue
      if (spans === plan.galleries && v < 0.29 - half) return null
      const base = levelAt(d, u),
        level = Math.round((previous - base) / levelHeight)
      if (level !== 1 && level !== 2) continue
      const y = base + level * levelHeight
      if (Math.abs(previous - y) < 0.33) return clear(y)
    }
  }
}
