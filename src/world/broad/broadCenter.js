// Broad Center (096). The south face follows the 2011 and 2017 photographs and
// the 2024 walking tour photo. Plan positions were read from those views
// against the surveyed footprint, so treat them as estimates of about half a
// metre. The west face of the north wing also follows the walking tour photo.
// The north screen and entrance use the walking tours and B23 returns.
// Unseen east surfaces repeat the south wall, with a lower metal wing.
// The 2011, 2017 and walking tour photos put the wing's parapet about a metre
// under the stone block's.
import { corner, westSetback } from './broadLanding'
import { stairLights, westLights, firstShade, shadePitch, glassSide, glassTurn, eastLight } from './broadWest'
import { broadNorth, broadReturn } from './broadNorth'
import { notch, broadRecess, hoodHeight, center, recess as northRecess } from './broadEntrance'
import { engrave, ink } from './broadLettering'

export const limestone = '#f1e9d6', tan = '#d2c2a2'
const coping = '#cfc8b8', metal = '#a7b3b7', panel = '#b1b6b4', frame = '#c3cacb'
const joint = '#8f999c', steel = '#b3b6b5'
const pane = '#415c6b', deepPane = '#315565', skyPane = '#517383', green = '#7f9e88'
const sides = [-1, 1]
// Drawn blinds seen in the eastern windows, as [column, floor, drop, colour].
// The ground floor's are tan and almost closed; the 2011 photograph shows a
// few pale ones half down above.
const tanBlind = '#8a7552', paleBlind = '#bcb8a9'
const blinds = [
  [0, 0, 1.92, tanBlind], [1, 0, 1.92, tanBlind], [2, 0, 1.92, tanBlind],
  [0, 2, 1.06, paleBlind], [2, 2, 1.06, paleBlind], [2, 1, 1.06, paleBlind],
]

// The eastern block's window columns, from the 2017 head-on photograph.
const columns = [-179.4, -176.4, -173.4]
const sills = [.75, 5.4, 10.1]
const bandHeights = [4.6, 9.2, 13.8]
// South faces of the stepped blocks, and their shared boundary.
const south = -209.46, annexWest = -217.1, divide = -208.1, bayWest = -199.08
// South face of the three-storey block behind them, and the north wing width.
const middle = -217, wingWidth = 7.44
const flat = '#b3b2ac'
// The metal-clad north wing: its plan and how far its roof stands below the
// rest. Its east side is the step up to the stone.
const wing = { west: -217.15, east: -209.71, north: -250.07, south: -223.14, drop: 1 }

// The main roof's outline, cut back to leave the lower wing and the set-back
// tower with the ledge below it. `outline` is build.js's, without the link.
export const broadRoofEdge = (outline) => [outline[0], ...notch, [wing.east, wing.north],
  [wing.east, -223.15], [-200.31, -223.15], [-200.31, -214], [-197.3, -214], [-197.3, -211],
  ...outline.slice(14)]
// The stair tower's plan and the top of its cap.
const tower = { west: -200.3, east: -193.3, north: -219.3, south: -214, top: 18.6 }
const towerCap = tower.top + .12
// The entrance recess, and the upper volume's front measured out from it.
const recess = -210.99, upperFront = south - recess - .42

// Roofs of the stepped blocks, and the annex's north face.
const annexTop = 6.3, blockTop = 10.55, ledgeTop = 9.5, threeTop = 15.72, annexNorth = -219.6
const stack = { x: -205, z: -221.5, r: .55, top: 18.2 }
// Posts of the glass balustrade on the lowest canopy slab, along the bay.
const balconyPosts = [5.9, 6.68, 7.47, 8.14]

// build.js hands the glass batch only to broadStairs, after the massing is
// drawn. broad() notes the balcony panes here, keyed by its wall batch.
const balconies = new WeakMap()
export const balconyPanes = (b) => balconies.get(b) ?? []

// Glass panes between the front posts and along the west side, as glass-batch
// box arguments. They follow outline edge 13, the entrance bay.
function balustrade(o) {
  const [x, z] = o.p[13], [X, Z] = o.p[14]
  const length = Math.hypot(X - x, Z - z), a = (X - x) / length, c = (Z - z) / length
  const turn = Math.atan2(-c, a), y = o.base + 5.335
  const pane = (u, s, w, d) => [x + u * a - c * s, y, z + u * c + a * s, w, .95, d, '#86b8c8', turn]
  const front = balconyPosts.slice(1).map((to, i) =>
    pane((balconyPosts[i] + to) / 2, 1.98, to - balconyPosts[i] - .05, .03))
  return [...front, pane(balconyPosts[0], .99, .03, 1.93)]
}

// Collision. The western blocks step down in front of the three-storey block
// and the tower. `v` is the height above the eastern block's datum.
export const broadOpen = (x, z, v) =>
  westSetback(x,z) || broadRecess(x,z) ||
  // No geometry stands between the annex and the north wing.
  (x < -209.71 && z < annexNorth && z > -223.14) ||
  (x < tower.west && z > (x < -209.71 ? annexNorth : middle) && v > (x < divide ? 7 : 10.5)) ||
  // In front of the tower, past the two-storey roof and the ledge beside it.
  (x < -197.3 && z > tower.south && v > 10.5)

// Masses that collide beyond the mapped outline and block roofs: the upper
// volume over the entrance, the three-storey block where it fills a notch, and
// its exhaust stack. Queries without a height place roof equipment, so skip them.
export const broadSolid = (x, z, v) =>
  (x >= -197.3 && x <= -190.9 && z >= recess && z <= south - .42 && v >= 9.5 && v <= 14.2) ||
  (x >= -209.71 && x <= tower.west && z >= -222.56 && z <= -220.62 &&
    v >= -2.5 && v < threeTop + .45) ||
  (v >= threeTop && v < stack.top + .45 && Math.hypot(x - stack.x, z - stack.z) < stack.r)

// Mechanical runs on the roof, as x, z, length and width. roofs.js draws them.
export const broadPlant = [[-191, -224, 31, 5], [-182, -241, 27, 4]]

// Flight climbs over the roof below it, so each block reports its own.
export function broadRoof(b, x, z) {
  const hood=hoodHeight(x,z)
  if(hood!==undefined) return hood
  if (x >= tower.west && x <= tower.east && z >= tower.north && z <= tower.south)
    return b.base + towerCap
  // The runs and their ducts stand well above the parapet. b.top clears them.
  if (broadPlant.some(([u, v, length, width]) =>
    Math.abs(x - u) <= length / 2 + .5 && Math.abs(z - v) <= width / 2 + .5)) return b.top
  if (x >= -209.71 && x < tower.west && z <= middle && z > -223.15) return b.base + threeTop
  // The wing's parapet, a drop below the coping that tops the main walls.
  if (x < wing.east && z <= wing.south) return b.base + b.h + .32 - wing.drop
  if (x < divide && z >= annexNorth) return b.base + annexTop
  if (x >= divide && x < bayWest && z > middle) return b.base + blockTop
  if (x >= bayWest && x < -197.3 && z > tower.south) return b.base + ledgeTop
  // The main parapet. b.top is a taller allowance used for hiding labels.
  return b.base + b.h + .32
}

// A projecting stone course along a south or west face.
function bandSouth(b, y, x, X, z, heights) {
  for (const v of heights) b.box((x + X) / 2, y + v, z + .02, X - x + .04, .22, .05, tan)
}
function bandWest(b, y, x, z, Z, heights) {
  for (const v of heights) b.box(x - .02, y + v, (z + Z) / 2, .05, .22, Z - z + .04, tan)
}

// The wing's flat roof, and the stone face where the main block steps above it.
function wingRoof(b, o) {
  const y = o.base, low = o.h - wing.drop
  const rear = o.p[2]
  const at = ([x, z]) => [x, y + low, z]
  const joint=at([wing.east,corner.wall])
  b.quad(at(rear), at([wing.east, -223.15]), joint, at([corner.west,corner.wall]), flat)
  b.quad(at([corner.east,corner.wall]), joint, at([wing.east,wing.north]), at([corner.east,wing.north]), flat)
  // From just under the lower roof to the main parapet, behind the north wall.
  const foot = low - .1, head = o.h + .2, north = wing.north + .02, south = -223.15
  b.box(wing.east + .14, y + (foot + head) / 2, (north + south) / 2, .28, head - foot, south - north, limestone)
  // It starts inside the north face's coping and stops at the three-storey one.
  const from = north + .23, to = -223.2
  b.box(wing.east, y + o.h + .26, (from + to) / 2, .5, .12, to - from, coping)
}

// Massing behind the walls: the annex, two-storey block, the three-storey
// block behind them and the stair tower.
export function broad(b, o) {
  const y = o.base
  const stone = (x, X, z, Z, top, bottom = -2.5) =>
    b.box((x + X) / 2, y + (top + bottom) / 2, (z + Z) / 2, X - x, top - bottom, Z - z, limestone)

  // One-storey annex under a low sloping metal roof, high at the west end.
  stone(annexWest, divide, -219.6, south, 5)
  bandSouth(b, y, annexWest, divide, south, [bandHeights[0]])
  bandWest(b, y, annexWest, -219.6, south, [bandHeights[0]])
  const roof = (x, v, z) => [x, y + v, z]
  const front = south - .22, back = -219.3, east = -209.9, high = 6.3, low = 5.16
  b.quad(roof(annexWest, 5, front), roof(east, 5, front), roof(east, low, front), roof(annexWest, high, front), metal)
  b.quad(roof(annexWest, high, front), roof(east, low, front), roof(east, low, back), roof(annexWest, high, back), panel)
  b.quad(roof(annexWest, 5, back), roof(annexWest, 5, front), roof(annexWest, high, front), roof(annexWest, high, back), metal)
  b.quad(roof(east, 5, back), roof(annexWest, 5, back), roof(annexWest, high, back), roof(east, low, back), metal)
  b.quad(roof(east, 5, front), roof(east, 5, back), roof(east, low, back), roof(east, low, front), metal)
  b.box(annexWest - .02, y + 1.3, -210.55, .06, .66, .45, pane)

  b.box((east + divide) / 2, y + 5.02, (south + back) / 2 - .2, divide - east, .05, south - back - .4, flat)

  // Two-storey block. Its door belongs to the south face, edge 11.
  stone(divide, bayWest, middle, south, 10.5)
  bandSouth(b, y, divide, bayWest, south, [bandHeights[0], 9.4])
  bandWest(b, y, divide, middle, south, [bandHeights[0], 9.4])
  b.box((divide + bayWest) / 2, y + 10.55, south - .1, bayWest - divide + .1, .1, .34, coping)
  b.box(divide + .1, y + 10.55, (middle + south) / 2, .34, .1, south - middle, coping)
  b.box((divide + bayWest) / 2 + .1, y + 10.52, (middle + south) / 2 - .1, bayWest - divide - .4, .05, south - middle - .5, flat)
  b.box(divide - .02, y + 7.15, south - .33, .06, 3.5, .3, pane)
  for (const z of [-211.8, -213, -214.2]) b.box(divide - .02, y + 7.75, z, .06, .42, .4, pane)

  // Three-storey block and its exhaust stack, set back above the two above.
  // Its courses sit lower than the eastern block's in the walking tour photo.
  stone(-209.71, -200.3, -223.15, middle, 15.6)
  bandSouth(b, y, -209.71, -200.3, middle, [8.4, 12.6])
  bandWest(b, y, -209.71, -223.15, middle, [bandHeights[0], 8.4, 12.6])
  b.box(-205, y + 15.66, (-223.15 + middle) / 2, 9.5, .12, middle + 223.25, coping)
  b.cyl(stack.x, y + stack.top - 1.3, stack.z, stack.r, 2.6, '#dcdcd6')
  // A short vent beside the stack, near enough the edge to show from the lawn.
  b.cyl(stack.x - 1.6, y + threeTop + .275, -218.6, .45, .55, '#dcdcd6')
  balconies.set(b, balustrade(o))
  wingRoof(b, o)

  // Stair tower: plain stone to the south, glazed to the west.
  stone(tower.west, tower.east, tower.north, tower.south, tower.top, 9.4)
  bandSouth(b, y, tower.west, tower.east, tower.south, [13.6])
  b.box(-196.8, y + tower.top + .06, -216.65, 7.1, .12, 5.4, frame)
  b.box(-200.33, y + 14.4, -216.65, .06, 7.8, 4.9, skyPane)
  for (let v = 11.35; v < 18; v += .86) b.box(-200.37, y + v, -216.65, .06, .07, 4.9, frame)
  for (const z of [-218.28, -216.65, -215.02]) b.box(-200.38, y + 14.4, z, .08, 7.8, .08, frame)
}

// Narrow punched window between two thin metal blades.
function slot(box, u, sill, height = 2.1) {
  const v = sill + height / 2
  box(u, v, .95, height, .03, .06, pane)
  for (const s of sides) box(u + s * .56, v, .15, height + .24, .07, .14, frame)
  box(u, sill - .05, 1.27, .1, .09, .18, frame)
  box(u, sill + height + .04, .95, .08, .05, .1, frame)
}

function copingLine(box, L, top) {
  box(L / 2, top + .06, L + .1, .12, 0, .5, coping)
}

// Stone wall with tan bands, used by every face of the eastern masonry.
function stoneWall(o, L, plane, box, stopsShort = false) {
  plane(0, -4, L, o.h + 4.2, 0, limestone)
  for (const v of bandHeights) box(L / 2, v, L, .22, .02, .05, tan)
  if (stopsShort) box((L-.3)/2, o.h+.26, L-.2, .12, 0, .5, coping)
  else copingLine(box, L, o.h + .2)
}

// Faces without a reference repeat the south pattern in groups of three.
function patternFace(o, L, plane, box, pos, ground, door) {
  stoneWall(o, L, plane, box, door)
  const groups = L < 8 ? (L < 3.5 ? 0 : 1) : Math.max(1, Math.round(L / 16))
  const offsets = L < 8 ? [0] : [-3, 0, 3]
  const level = (u) => {
    const [x, , z] = pos(u, 0, .4)
    return ground(x, z) - o.base
  }
  for (let j = 0; j < groups; j++)
    for (const offset of offsets) {
      const u = (j + .5) * L / groups + offset
      for (const sill of sills) {
        if (door && sill === sills[0] && Math.abs(u - L / 2) < 1.9) continue
        // Lift a sill that the rising ground would bury.
        const foot = Math.max(sill, level(u) + .3)
        const height = sill + 2.1 - foot
        if (height > .7) slot(box, u, foot, height)
      }
    }
  if (!door) return
  const u = L / 2, v = level(u)
  box(u, v + 1.3, 2.1, 2.6, .03, .06, frame)
  for (const s of sides) {
    box(u + s * .47, v + 1.21, .88, 2.34, .07, .05, deepPane)
    box(u + s * .12, v + 1.1, .045, .42, .13, .06, steel)
  }
  box(u, v + 2.82, 2.7, .16, .4, .85, panel)
}

// White floodlight on a short post. It stands on the coping, `top`, and stays
// behind the coping's front edge, `front`, so its shadow never crosses the wall
// or the lettering below, wherever the sun is.
function lamp(box, u, top, front) {
  box(u, top + .1, .08, .2, front - .1, .08, steel)
  box(u, top + .31, .5, .22, front - .1, .2, '#eef0ee')
}

// South face of the western blocks: the green service door under its grey
// canopy. The door sits on the ground, which is lower here than at the datum.
function westDoor(o, i, box, pos, ground) {
  const u = -203.6 - o.p[i][0]
  const [x, , z] = pos(u, 0, .3)
  const v = ground(x, z) - o.base
  box(u, v + 1.56, 3.05, 3.14, .02, .04, coping)
  box(u, v + 1.17, 2, 2.34, .05, .06, green)
  for (const s of sides) box(u + s * 1.04, v + 1.21, .08, 2.42, .07, .1, frame)
  box(u, v + 2.38, 2.16, .08, .07, .1, frame)
  box(u + .68, v + 1.1, .06, .34, .11, .08, steel)
  box(u + .03, v + 3.55, 4.65, .6, .25, .5, panel)
  for (const X of [-207, -200.6]) lamp(box, X - o.p[i][0], 10.6, .05)
}

// Low roof rail above the metal-clad north wing. Posts stand on the coping,
// whose top is .12 above `h`.
function rail(box, length, h, from = 0, to = length, sharedStart = false, sharedEnd = false) {
  const span = to - from, n = Math.max(1, Math.round(span / 1.5))
  for (let j = sharedStart ? 1 : 0; j <= n - (sharedEnd ? 1 : 0); j++) {
    box(from + j * span / n, h + .365, .05, .49, -.12, .05, steel)
  }
  box((to + from) / 2, h + .64, span, .06, -.12, .06, steel)
}

function metalWall(o, L, plane, u = 0) {
  const top = o.h - wing.drop
  plane(u, -4, L, top + 4.2, 0, metal)
  for (let v = .3; v < top; v += .95) plane(u, v, L, .035, .012, joint)
}

// The stair glazing turns around the setback. Absolute sills follow the
// survey. The near-corner louvres are estimated from the walk.
function stairGlass(o, plane, box, u, width) {
  for (const [base, head, n] of stairLights) {
    const v = base - o.base,
      h = head - base,
      step = h / n
    const left = u - width / 2
    plane(left - 0.05, v - 0.05, width + 0.1, h + 0.1, 0.054, '#292e31')
    plane(left, v, width, h, 0.073, n === 3 ? '#27353c' : deepPane)
    for (let i = 0; i <= n; i++) box(u, v + step * i, width + 0.075, 0.044, 0.102, 0.046, frame)
    for (const s of sides) box(u + (s * width) / 2, v + h / 2, 0.048, h + 0.03, 0.104, 0.053, frame)
    if (base < 14) {
      for (let j = 0; j < 4; j++)
        box(u, v + h - (step * (j + 0.5)) / 4, width - 0.07, 0.054, 0.105, 0.019, '#586769')
    }
  }
}

// Reuse the outline's axes for the three new faces. Metal joints turn
// the corners. End coping covers the full width of the side coping.
function wingSection(o, plane, box, offset, back, len, end) {
  const panel = (u, v, w, h, s, c) => plane(offset + u, v, w, h, s - back, c)
  const part = (u, v, w, h, s, d, c) => box(offset + u, v, w, h, s - back, d, c)
  metalWall(o, len, panel)
  const top = o.h - wing.drop + 0.2
  const trim = end ? 0.5 : -0.5
  part(len / 2, top + 0.06, len + trim, 0.12, 0, 0.5, coping)
  // Mitre the inner corner using one common post. At an outer corner
  // the side rail ends flush against the end rail.
  if (end) rail(part, len, top, back ? -.15 : 0, len - .09)
  else rail(part, len, top, .15, len + (back ? .09 : 0), true, !!back)
  return [panel, part]
}

// West face of the north lab wing: grey panels and slatted sunshades.
function westWing(b, o, L, plane, box, pos) {
  const cut = corner.depth,
    visible = L - cut
  wingSection(o, plane, box, 0, corner.width, cut, false)
  const [panel, part] = wingSection(o, plane, box, cut, 0, visible, false)
  stairGlass(o, panel, part, glassSide, 2.12)
  const top = o.h - wing.drop
  const pitch = shadePitch,
    first = firstShade
  for (let j = 0; j < 6; j++)
    plane(first + (j - 0.5) * pitch - 0.025, -4, 0.05, top + 4, 0.014, joint)
  for (let k = 0; k < 6; k++) {
    const u = first + k * pitch
    for (const [bottom, head] of westLights) {
      const sill = bottom - o.base,
        top = head - o.base,
        h = top - sill
      plane(u - 0.62, sill, 1.24, h, 0.075, '#292e31')
      plane(u - 0.56, sill + 0.068, 1.12, h - 0.135, 0.101, pane)
      box(u, sill, 1.42, 0.1, 0.15, 0.34, '#bbc4ca')
      for (const s of sides) {
        box(u + s * 0.65, sill + h / 2, 0.08, h + 0.04, 0.1, 0.17, '#d2d8da')
        box(u + s * 0.63, top - 1.07, 0.045, 0.045, 0.52, 0.94, '#59636d')
      }
      const edge = (side, t) => pos(u + side * 0.72, top - 1.08 * t, 0.09 + 0.91 * t)
      for (let i = 0; i < 6; i++) {
        const a = i / 6,
          d = (i + 1) / 6
        b.quad(edge(-1, d), edge(1, d), edge(1, a), edge(-1, a), '#8896a4')
        box(u, top - 1.08 * d, 1.45, 0.036, 0.09 + 0.91 * d, 0.04, '#657381')
      }
    }
  }
}

// The south end of the north wing shows behind the annex roof.
function wingEnd(o, L, plane, box) {
  const top = o.h - wing.drop
  metalWall(o, L, plane)
  for (const u of [1.3, L - 1.5]) plane(u, -4, .06, top + 4, .014, joint)
  for (const v of [9, 13.7]) plane(.9, v, L - 1.9, .07, .02, '#8a969b')
  copingLine(box, L, top + .2)
  rail(box, L, top + .2)
}

// Glass and grey metal stair hall between the stone blocks. u runs east from
// the two-storey block and s runs south from the back of the recess.
function entranceBay(b, o, L, plane, box) {
  const y = o.base, back = -2.9
  // Stone continues past the two-storey block on the ground floor.
  b.box(-197.99, y + 1.9, -210.22, 2.18, 5.8, 1.52, limestone)
  b.contacts?.box(-197.99, -210.22, 2.18, 1.52, 0, y - 1, y + 4.8)
  plane(2.18, -4, L - 2.18, 8.8, 0, metal)
  plane(0, 4.8, L, 4.7, 0, metal)
  // The upper volume stands forward of the tower, with louvres to the west.
  box(4.97, 11.85, 6.38, 4.7, (upperFront + back) / 2, upperFront - back, metal)
  b.box(-197.33, y + 11.85, -211.6, .05, 4.1, 2.5, skyPane)
  for (let v = 10.2; v < 13.8; v += .6) b.box(-197.37, y + v, -211.6, .07, .08, 2.5, frame)
  // Close the roof edge beside it, and the ledge below the set-back tower.
  b.box(-198.19, y + 9.45, -212.5, 1.78, .1, 3, panel)
  b.box(-197.25, y + 14.9, -212.5, .1, 1.4, 3, limestone)
  plane(1.78, 14.2, L - 1.78, o.h - 14, 0, limestone)
  copingLine((u, v, w, H, s, D, color) => box(u + .89, v, w - 1.78, H, s, D, color), L, o.h + .2)
  // Panel joints, beginning east of the stone on the ground floor.
  for (let v = .46; v < 9.3; v += .76) {
    const west = v < 4.8 ? 2.18 : 0
    plane(west, v, L - west, .03, .012, joint)
  }
  for (let v = 9.95; v < 14; v += .76) box(4.97, v, 6.38, .03, upperFront + .005, .015, joint)
  entranceOpenings(box)
}

// Windows, doors, canopy slabs, balcony rail and fin of the entrance bay.
function entranceOpenings(box) {
  // A gridded window with frames at the given mullion positions.
  function glazed(u, U, v, V, s, rows, splits = [], color = pane) {
    const w = U - u, h = V - v, x = (u + U) / 2
    box(x, v + h / 2, w, h, s, .06, color)
    for (let j = 0; j <= rows; j++) box(x, v + h * j / rows, w + .08, .06, s + .03, .05, frame)
    for (const at of [u, ...splits, U]) box(at, v + h / 2, .07, h, s + .04, .05, frame)
  }
  glazed(2.38, 3.78, 9.7, 12.9, upperFront + .02, 5)
  glazed(5.98, 7.68, 9.6, 12.9, upperFront + .02, 5)
  glazed(.22, 3.68, 4.9, 8.4, .03, 5, [2.48])
  glazed(2.28, 3.68, .96, 3.68, .03, 4)

  // Right-hand column: entrance, balcony door and their transoms.
  const u = 6.83
  glazed(u - .85, u + .85, 2.36, 3.66, .03, 1, [], deepPane)
  glazed(u - .85, u + .85, 6.86, 8.3, .03, 1, [], deepPane)
  for (const [sill, height] of [[.04, 2.22], [4.9, 1.9]]) {
    for (const s of sides) {
      box(u + s * .42, sill + height / 2, .8, height, .04, .06, deepPane)
      box(u + s * .09, sill + 1.05, .04, .4, .11, .05, steel)
      box(u + s * .88, sill + height / 2, .08, height, .07, .1, frame)
    }
    box(u, sill + height / 2, .08, height, .07, .08, frame)
    box(u, sill + height + .04, 1.84, .1, .07, .1, frame)
  }
  // Three canopy slabs, each running on as a flush panel across the stone.
  for (const v of [4.33, 8.98, 13.64]) {
    box(7.08, v, 2.4, 1.05, 1.02, 2.05, panel)
    box(8.78, v, 1.24, 1.05, south - recess + .02, .04, panel)
  }
  // Balcony posts and top rail on the lowest slab. broadStairs adds the glass.
  for (const at of balconyPosts) box(at, 5.34, .05, .97, 1.98, .05, frame)
  box(7.02, 5.84, 2.28, .06, 1.98, .05, frame)
  box(5.9, 5.84, .05, .06, 1, 2, frame)
  // Fin beside the upper volume: a thin blade, with louvres running back from
  // it and struts across the narrow gap.
  box(1.27, 11.35, .32, 3.75, upperFront, .2, metal)
  for (const v of [9.9, 12.9]) box(1.6, v, .36, .09, upperFront - .05, .09, frame)
  for (let v = 9.9; v < 13.2; v += .55) box(1.27, v, .08, .07, upperFront - 1.05, 1.9, joint)
  box(1.27, 11.35, .1, 3.75, upperFront - 1.97, .1, frame)
}

// Eastern stone block: lettering, dedication and three windows per floor.
function eastBlock(b, o, i, L, plane, box, pos) {
  const [x] = o.p[i], at = (X) => X - x
  stoneWall(o, L, plane, box)
  for (const X of columns) {
    for (const sill of sills) slot(box, at(X), sill, 2.15)
    box(at(X), .42, .2, .5, .06, .12, frame)
  }
  for (const [column, floor, drop, color] of blinds)
    box(at(columns[column]), sills[floor] + 2.15 - drop / 2, .95, drop, .065, .02, color)
  for (const v of [7.05, 11.8]) box(at(-188.8), v, .6, .75, .01, .04, joint)
  for (const X of [-190.6, -182.8, -175.1]) lamp(box, at(X), o.h + .32, .22)
  const letter = (corners) => b.quad(...corners.map(([u, v]) => pos(u, v, .04)), ink)
  engrave(letter, 'BROAD CENTER', at(-186.8), 16.1, 14.1, .7, true)
  engrave(letter, 'EDYTHE AND ELI BROAD', at(-187.6), 2.7, 2.14, .17)
  engrave(letter, 'CENTER FOR THE BIOLOGICAL SCIENCES', at(-188.6), 4.7, 1.76, .17)
}

// The north face, running west. Its west end is the north wing, so the metal
// cladding returns there.
function northFace(b, o, L, plane, box, pos, ground) {
  const east = L - wingWidth
  broadNorth(b, o, plane, box, pos, ground, east)
  const { left, right, back, width } = northRecess
  const cap = o.h + 0.26
  for (const [start, end] of [
    [-0.25, left],
    [right, east],
  ])
    box((start + end) / 2, cap, end - start, 0.12, 0, 0.5, coping)
  for (const u of [left - 0.25, right + 0.25])
    box(u, cap, 0.5, 0.12, (back - 0.25) / 2, -back - 0.25, coping)
  box(center, cap, width + 1, 0.12, back - 0.25, 0.5, coping)
  const forward = wingWidth - corner.width
  wingSection(o, plane, box, east, 0, forward, true)
  const [panel, part] = wingSection(o, plane, box, east + forward, corner.depth, corner.width, true)
  stairGlass(o, panel, part, corner.width - glassTurn, 2.39)
}

// One outline edge, numbered as in build.js. Edges 3 to 10 lie inside the
// massing drawn by broad().
export function broadFace(b, o, i, L, plane, box, pos, ground) {
  if (i === 0) northFace(b, o, L, plane, box, pos, ground)
  else if (i === 19 || i === 20) {
    // Silver cladding turns back to the east stair. The short side is
    // blind in the view from Chen (walking tour, 54–58 s and 102 s).
    broadReturn(b, o, plane, pos, ground, L)
    const head = o.h + .2
    box(L / 2, head + .06, L + (i === 19 ? .5 : -.5), .12, 0, .5, coping)
    if (i === 19) rail(box, L, head, .12, L + .12)
    else rail(box, L, head, -.09, L - .12, true)
    if (i === 19) stairGlass(o, plane, box, eastLight, 2)
  } else if (i === 16 || i === 18) patternFace(o, L, plane, box, pos, ground, i === 18)
  else if (i === 1) westWing(b, o, L, plane, box, pos)
  else if (i === 2) wingEnd(o, L, plane, box)
  else if (i === 11) westDoor(o, i, box, pos, ground)
  else if (i === 12) {
    // East face of the two-storey block inside the entrance recess.
    plane(0, -4, L, 14.5, 0, limestone)
    box(.36, 6.65, .3, 3.5, .03, .06, pane)
  } else if (i === 13) entranceBay(b, o, L, plane, box)
  // The short walls in the recess and at the link carry the same parapet.
  else if (i === 14 || i === 17) stoneWall(o, L, plane, box)
  else if (i === 15) eastBlock(b, o, i, L, plane, box, pos)
  return true
}

// Low strap-leaf bed along the south wall and bollards by the path east of
// the lawn. Positions are estimated from the 2011 and 2017 photographs.
// The bed breaks for the mapped steps below the green door and for the glass
// entrance.
export function broadGrounds(b, g) {
  for (const [start, end] of [[-216, -206.3], [-202.7, -193.5], [-189.1, -179.8]]) {
    // Dark mulch in short runs that follow the slope.
    const runs = Math.ceil((end - start) / 3), step = (end - start) / runs
    for (let i = 0; i < runs; i++) {
      const x = start + (i + .5) * step
      b.box(x, g(x, -208.9) + .02, -208.9, step, .12, .82, '#59483a')
    }
    const n = Math.round((end - start) / .4)
    for (let i = 0; i <= n; i++) {
      const x = start + (end - start) * i / n
      const z = -208.9 + .14 * Math.sin(i * 2.3), y = g(x, z)
      for (let j = 0; j < 9; j++) {
        const a = i * 1.7 + j * .7, reach = .25 + .1 * Math.sin(i + j * 2)
        const height = .46 + .13 * Math.sin(i * 3 + j * 1.3)
        const dx = Math.sin(a) * .07, dz = Math.cos(a) * .07
        const tx = x + Math.cos(a) * reach, ty = y + height, tz = z - Math.sin(a) * reach * .8
        b.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [tx + dx * .25, ty, tz + dz * .25],
          [tx - dx * .25, ty, tz - dz * .25], j % 2 ? '#4b6b34' : '#5d7f3a')
      }
      if (i % 2) continue
      for (const s of sides) {
        const u = x + s * .13, v = y + .56 + .06 * Math.sin(i + s), w = z + .16 * s
        b.quad([u - .11, v, w], [u, v - .03, w + .11], [u + .11, v, w], [u, v + .05, w - .11], '#e59a2f')
      }
    }
  }
  // Aggregate bollards with metal caps along the lawn edge of the path.
  for (let i = 0; i < 6; i++) {
    const x = -167.9, z = -171 - i * 5.4, y = g(x, z)
    b.cyl(x, y + .38, z, .17, .84, '#d5c3a3')
    b.cyl(x, y + .9, z, .185, .2, '#83867d')
    b.contacts?.circle(x, z, .185, y - .1, y + 1)
  }
}
