// Powell-Booth's sunken roof: the pale deck inside its raised frame, the plant
// box in the northeast and the sloping slab over the west wall.
import { ShapeUtils, Vector2 } from 'three'
import { inside } from '../../engine/polygons'
import {
  plantBox, powellDeck, powellInner, powellPeak, powellRim, slab, slabTop,
} from './powellPlan'

const frame = '#e6e1d2', pale = '#ebe8df', membrane = '#d5d1c5', casing = '#d7d6cd'

function flat(b, rings, y, color) {
  const [outline, ...holes] = rings.map(ring => ring.map(p => new Vector2(...p)))
  // Triangulation drops a repeated closing point, so index the rings after it.
  const triangles = ShapeUtils.triangulateShape(outline, holes)
  const points = [outline, ...holes].flat()
  for (const tri of triangles)
    for (const i of tri) b.vertex(points[i].x, y, points[i].y, color)
}

// A wall from p to q, facing out of a clockwise outline.
function wall(b, [x, z], [X, Z], foot, head, color) {
  b.quad([x, foot, z], [X, foot, Z], [X, head, Z], [x, head, z], color, .9)
}

// Sunken deck, inside faces and frame top. The outer face belongs to the
// facade or casing, so the frame never repeats it.
function tray(b, outer, inner, deck, rim, color) {
  flat(b, [outer, inner], rim, color)
  flat(b, [inner], deck, membrane)
  inner.forEach((p, i) => wall(b, inner[(i + 1) % inner.length], p, deck, rim, color))
}

// Corners of a rectangle, wound like the surveyed outlines.
const ring = ({ left, right, north, south }, by = 0) => [
  [left + by, north + by], [left + by, south - by], [right - by, south - by], [right - by, north + by],
]

function plant(b) {
  const outline = ring(plantBox)
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    // A side on the frame or facade rises from the frame top instead.
    const open = [.1, .3, .5, .7, .9].some(t =>
      inside(powellInner, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    wall(b, p, q, open ? powellDeck : powellRim, powellPeak, casing)
  })
  tray(b, outline, ring(plantBox, plantBox.curb), plantBox.deck, powellPeak, casing)
}

// A closed slab: top, underside and four edges.
function projection(b) {
  const { left, right, north, south, depth } = slab
  const at = ([x, z], drop) => [x, slabTop(x) - drop, z]
  const corners = [[left, north], [left, south], [right, south], [right, north]]
  const [nw, sw, se, ne] = corners.map(p => at(p, 0))
  const [NW, SW, SE, NE] = corners.map(p => at(p, depth))
  b.quad(sw, se, ne, nw, pale)
  b.quad(NW, NE, SE, SW, pale, .8)
  for (const [p, q, Q, P] of [[NW, SW, sw, nw], [SW, SE, se, sw], [SE, NE, ne, se], [NE, NW, nw, ne]])
    b.quad(p, q, Q, P, pale, .9)
}

// The survey sees only the slab's top. Carry it on a low enclosure, which
// flight already treats as solid, so nothing hangs over the deck.
function enclosure(b) {
  const [[west]] = powellInner
  const east = slab.right - .15, north = slab.north + .15, south = slab.south - .15
  const under = x => slabTop(x) - slab.depth
  const sides = [[[west, south], [east, south]], [[east, south], [east, north]], [[east, north], [west, north]]]
  for (const [[x, z], [X, Z]] of sides)
    b.quad([x, powellDeck, z], [X, powellDeck, Z], [X, under(X), Z], [x, under(x), z], casing, .9)
}

export function powellRoof(b, o) {
  tray(b, o.p, powellInner, powellDeck, powellRim, frame)
  plant(b)
  enclosure(b)
  projection(b)
}
