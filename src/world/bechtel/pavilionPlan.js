import { westPlan } from '../../gameplay/northLevels'
import { northTrees } from './northCourt'

// The dining tables occupy the western section of the rotated glass hall.
// Both the shell and the indoor scenery use this coordinate frame.
export const pavilion = { x: 76.74, z: -288.66, angle: -.138, west: -6.15, halfWidth: 7.2 }
// Height and spacing are inferred from the event plan and courtyard
// photographs. Keep the outer doors and columns on the same axes inside.
export const sidePosts = [-10, -8.5, -7.35, -5, -3.33, -1.67, 0, 1.67, 3.33, 5, 7.35, 8.5, 10]
export const sideDoors = [-6.175, 6.175]
export const beams = [-9.85, -5, 0, 5, 9.85]
export const westPosts = [-4.16, -2.64, -1.12, 1.12, 2.64, 4.16]
export function fromCampus(x, z) {
  const dx = x - pavilion.x, dz = z - pavilion.z
  const c = Math.cos(pavilion.angle), s = Math.sin(pavilion.angle)
  return [-s * dx - c * dz, c * dx - s * dz - pavilion.west]
}

// Facilities maps the recessed glass between (58.09,-279.98) and
// (64.39,-279.99). The roof returns to a straight line along Moore
// Walk. The north wall still follows the angled edge of the lawn.
export const gate = { x: 61.24, z: -279.98 }
export const hallRoof = [[56.9,-277.52], [94.62,-277.52], [97.08,-295.03], [59.55,-300.26], [56.9,-281.18]]
export const gateTrees = [
  [54.83, -273.35, 4.54], [65.91, -273.19, 5.13], [67.06, -269.1, 4.76],
]
// Return walls estimated from the planted edges on the site plan.
export const gateWalls = [
  [64.38,-269.16,.27,5.28], [66.54,-271.8,6.14,.28], [63.61,-273.59,.28,3.58],
  [66.66,-275.27,5.92,.22], [69.51,-273.58,.2,3.34],
  [67.1,-266.62,5.02,.2], [69.51,-269.18,.2,4.96],
]
export const gateBeds = [
  [66.62,-273.54,5.76,3.34], [66.98,-269.17,4.93,4.93],
]
export const gateLamps = [[57.96,-268.87], [57.96,-271.9], [57.96,-275.05]]

export function gatePaving(c, atlas = false) {
  c.fillStyle = atlas ? '#fff9e9' : '#d7c8b4'
  c.fillRect(57.8, -280.1, 6.8, 13.72)
  c.fillRect(63.6, -279.98, 24.1, 4.6)
  c.fillStyle = atlas ? '#648048' : '#52633b'
  c.fillRect(47.1, -278.04, 10.99, 11.59)
  if (!atlas) {
    c.fillStyle='#977355'
    c.fillRect(51.2,-270.5,6.87,4.05)
  }
  c.fillRect(63.73, -275.38, 5.88, 3.58)
  c.fillRect(64.5, -271.78, 5.11, 5.26)
}

// Centre, span and storeys of the residence wings facing this courtyard.
export const wings = [
  [44.78, -327.02, 54.1, 16.52, 3, [0, 1, 2, 3]],
  [95.15, -332.86, 41.42, 16.47, 3, [0, 1, 2, 3]],
  [27.03, -298.52, 17.14, 40.81, 2, [0, 1, 3]],
  [45.8, -282.83, 20.36, 9.41, 2, [0, 1, 2]],
  [107.89, -293.99, 14.86, 34.51, 3, [0, 1, 2, 3]],
  [110.15, -319.9425, 10.83, 9.365, 3, [1, 3]],
]

// Mapped return at the service door. Keep the two-storey roof open above it.
export const westRecess = { x: 21.245, north: -318.35, south: -315.14 }

// North walls along Del Mar. The Facilities polygon, 2017 sections and
// overhead view all show the steps. Keep a straight wall behind the stair
// instead of joining the tips of the two wings on a diagonal.
export const northLink = [71.83, -325.1, 74.44, -325.1, 71.83, -333.9, 74.44, -333.9, 3]
export const eastLink = [115.32, -311.245, 115.565, -315.26, 104.735, -311.245, 104.735, -315.26, 3]

// [left, right, north] runs along each frontage. The east block has an
// additional west-facing notch above the stair connection.
export const streetWalls = {
  44.78: [
    [17.73,25.09,-335.28], [25.09,26.58,-334.28], [26.58,40.49,-335.28],
    [40.49,43.89,-333.85], [43.89,71.25,-335.28], [71.25,71.83,-333.9],
  ],
  95.15: [[74.44,102.41,-341.095], [102.41,105.61,-340], [105.61,115.86,-341.095]],
}
export const eastNotch = { left:74.44, wall:75.66, north:-336.70, south:-333.90 }

// Solids, flight collision and the inset roof skin use the same cuts.
// A recessed run widens as the adjacent two returns step inward.
export function streetParts(x, trim=0) {
  const runs = streetWalls[x]
  const back = (x===44.78 ? -318.76 : -324.625) - trim
  const parts = []
  for (const [i,[l,r,z]] of runs.entries()) {
    const left = l + (runs[i-1]?.[2]<z ? -trim : trim)
    const right = r + (runs[i+1]?.[2]<z ? trim : -trim)
    if (l===eastNotch.left) {
      const { wall, north, south } = eastNotch
      parts.push([left,wall+trim,z+trim,north-trim], [left,wall+trim,south+trim,back])
      parts.push([wall+trim,right,z+trim,back])
    } else parts.push([left,right,z+trim,back])
  }
  return parts
}

// Both flight checks use the same three-storey shells, including the
// stepped walls along Del Mar. Leave the low west roof independent.
export const upperResidence = wings.filter(([, , , , floors]) => floors===3)
  .flatMap(([x,z,w,d]) => streetWalls[x] ? streetParts(x) : [[x-w/2,x+w/2,z-d/2,z+d/2]])

const graphite = '#292b2d', wood = '#ab683c', steel = '#343537'

export function louvres(box, w, levels) {
  const h = levels * 3.67
  box(0,h/2,-.09,w+.06,h,.22,graphite)
  for(let j=0;j<levels;j++){
    box(0,1.9+j*3.67,.06,w-.08,3.48,.11,'#517383')
    box(0,3.6+j*3.67,.14,w,.14,.24,steel)
  }
  const n=Math.ceil(w/.39)
  for(let i=0;i<n;i++) box(w*((i+.5)/n-.5),h/2,.26,.096,h,.31,wood)
}

// Omit entire bays, including projecting sills, at wing joins.
export function hiddenBay(x, z, face, floor, u) {
  // The two sets of five courtyard bays have their own window pattern.
  if (face === 0 && ((x === 44.78 && x + u > 35.6) || (x === 95.15 && x + u < 100.5))) return true
  // Concrete at the courtyard turn. No window sill can cross the stair.
  if (x === 45.8 && (face === 1 || (face === 2 && x - u > 45.92))) return true
  if (x === 107.89 && face === 3 && !floor && z+u+1.08 > -293.51 && z+u-1.08 < -278.66) return true
  if (x === 107.89 && face === 2 && x - u + 1.08 > 104.735) return true
  if (x === 95.15 && face === 0 && x + u + 1.08 > 104.735) return true
  if (x === 44.78 && face === 0 && floor < 2 && x + u - 1.08 < 35.6) return true
  // Dedicated Moore Walk and court elevations. At the eastern end leave
  // the broad screened bay beside the gate in the two-storey wing.
  if (x === 27.03 && (face === 0 || face === 1)) return true
  if (x === 45.8 && face === 0 && u < 3) return true
  return (x === 44.78 && face === 1) || (x === 95.15 && face === 3)
}

// LA B23 returns across the two runs step up in opposite directions.
// The platforms sit 2.07 m and 4.13 m above the paved court. The number
// of risers, steel profiles and height of the balustrade are estimates.
export function westStair(draw, support, guard) {
  const turn = 47.82, west = 45.92
  const { north: mid, east, top } = westPlan
  const width = 1.38, count = 12, run = .285, rise = top / (2 * count)
  const length = run * count, end = turn + length, half = count * rise
  const plate = (x, y, z, w, d, h) => {
    draw(x, y - h / 2, z, w, h, d, steel)
    support?.(x, y - h / 2, z, w, h, d, steel)
  }
  for (const s of [-1, 1]) {
    const z = mid + s * width / 2
    for (let i = 0; i < count; i++) {
      const x = turn + (i + .5) * run
      const y = half + (s < 0 ? -i : i + 1) * rise
      plate(x, y, z, run + .005, width, .077)
      if (s < 0 && i % 3 === 2)
        draw(x, y + .48, z - width / 2 + .045, .043, 1.09, .048, steel)
    }
    const x = turn + length / 2, y = half + s * half / 2
    const angle = s * Math.atan2(rise, run), len = Math.hypot(length, half)
    for (const side of [-1, 1])
      draw(x, y - .071, z + side * (width / 2 - .05), len, .179, .08, steel, angle)
    if (s > 0) continue // the centre screen rises between both sets of stringers
    const rail = z - width / 2 + .045
    for (const [offset, thickness] of [[1.075, .064], [.324, .034]])
      draw(x, y + offset, rail, len + .05, thickness, .055, graphite, angle)
    // Guard both sides at walking height. A flight viewed from below
    // mustn't let the camera pass through the high side of its steps.
    for (let i = 0; i < count; i++) {
      const level = half + s * rise * (i + .5)
      guard?.(turn + run * (i + .5), rail, run + .005, .08, -.1, level + 1.11)
    }
  }
  draw(turn + length / 2, 2.832, mid, length, 6.15, .19, '#afa89d')
  guard?.(turn + length / 2, mid, length, .19, -.243, 5.907)
  const full = half * 2
  plate((west + turn) / 2, half, mid, turn - west, width * 2, .178)
  plate((end + east) / 2, full, mid + width / 2, east - end, width, .187)
  // Short transverse channels tie the landing back to the concrete.
  // Leave the path and underside of the upper walk clear of columns.
  for (const x of [west + .093,turn - .093])
    draw(x, half - .273, mid + .145, .134, .215, 3, steel)
  draw((west + end) / 2, half - .193, mid + width - .027, end - west, .34, .245, steel)
  function fence(x, y, z, w, d, n) {
    for (const h of [.31, 1.075]) draw(x, y + h, z, w || .053, .058, d || .053, graphite)
    for (let i = 0; i <= n; i++)
      draw(x + w * (i / n - .5), y + .51, z + d * (i / n - .5), .047, 1.16, .047, steel)
    guard?.(x, z, w || .08, d || .08, -.1, y + 1.12)
  }
  fence(west + .04, half, mid, 0, width * 2 - .09, 3)
  fence((west + turn) / 2, half, mid - width + .045, turn - west, 0, 2)
  fence((end + east) / 2, full, mid + .045, east - end, 0, 6)
  fence(east - .04, full, mid + width / 2, 0, width, 1)
  // The outer end projects past the wing. Guard the exposed return.
  const wall = westPlan.right
  fence((wall + east) / 2, full, mid + width - .04, east - wall, 0, 2)
  // Only the central opening leads to the return. Both ends remain closed.
  for (const [l, r] of [[west, westPlan.opening], [westPlan.jamb, wall]])
    guard?.((l+r)/2, mid + width - .04, r-l, .08, -.1, full + 1.12)
}

// The rack row is on the apron between the stair and lawn in the
// 2024 aerial and the eastward view in ZGF's gallery.
export const bikeHoops = Array.from({ length: 10 }, (_, i) => [47.14 + i * .93, -293.37])
export const courtPlanters = [[43.4, -293.42], [58, -303.73], [58.75, -307.05]]
export const courtLamps = [[55.44, -309.63], [56.61, -304.27], [56.26, -299.52]]

// The paved apron surrounds lawn polygon 320 on the Facilities survey.
// Both ground maps and the view through the glass use campus coordinates.
export function westApron(c, atlas = false) {
  c.fillStyle = atlas ? '#fff9e9' : '#dfd2c0'
  c.fillRect(40.9, -310, 17.3, 22.46)
  c.fillRect(36, -290.4, 8.9, 2.86)
  // Paint joints on the shared paving, including the narrow diagonal
  // path. The lawn below clips their ends on both ground maps.
  c.fillStyle = atlas ? '#c7c2b8' : '#b9af9e'
  for (let z = -306; z < -289; z += 2.84) c.fillRect(54.41, z, 3.12, .026)
  c.fillStyle = '#81a251'
  c.beginPath()
  c.moveTo(42.14, -295.69)
  c.lineTo(54.81, -296.12)
  c.lineTo(56.59, -309.14)
  c.lineTo(42.12, -314.38)
  c.fill()
}

// The planted row facing the dining glass and the trees on the raised
// bed by the west door. Crown sizes are estimates from the courtyard views.
export const courtTrees = [
  [58, -303.73, 5.48], [58.75, -307.05, 4.32], [41.1, -297.2, 6.6], [40.6, -305.36, 7.2],
  [65.83, -304.14, 5.1], [71.76, -303.92, 4.5], [79.87, -302.86, 5.4],
  ...northTrees,
]

// Local +X faces the courtyard. Order is significant for saved seat IDs.
// Keep the simulator's everyday arrangement. The event plan has more tables.
export const pavilionTables = []
for (const side of [-1, 1])
  for (const column of [2.05, 5.36])
    for (let j = 0; j < 5; j++)
      pavilionTables.push([side * column, -7.3 + j * 3.55])

export function chairAt(x, z, index) {
  const a = ((index + .5) * 2 * Math.PI) / 6
  return [x + 1.195 * Math.sin(a), z + 1.195 * Math.cos(a), Math.PI + a]
}

// Garden-side furniture, shared by the campus and dining views. Positions are
// in the dining room's frame. block() reports one footprint per object.
export function gardenFurniture(box, block = () => {}) {
  const sides = [-1, 1], metal = '#343537', seat = '#2d3034'
  // White sofas face each other across one low teak table.
  for (const [z, face] of [[2.48, 1], [5.48, -1]]) {
    const x = 11.42
    for (const s of sides) {
      for (const t of sides) box(x + s * .857, .33, z + t * .34, .053, .66, .053, metal)
      box(x + s * .857, .642, z, .062, .057, .76, metal)
      box(x + s * .397, .384, z, .779, .137, .747, '#eeebe4')
      box(x + s * .397, .592, z - face * .32, .779, .341, .154, '#dedad2')
    }
    box(x, .271, z, 1.79, .073, .75, metal)
    block(x, z, 1.8, .8, .77)
  }
  box(11.42, .334, 3.98, 1.31, .052, .54, '#a47754')
  for (const s of sides) box(11.42 + s * .602, .155, 3.98, .062, .31, .43, metal)
  block(11.42, 3.98, 1.31, .54, .36)
  // Two square study tables, each with a chair on opposite sides.
  for (const z of [-4.35, -.87]) {
    const x = 11.43
    box(x, .74, z, .89, .04, .89, metal)
    for (const s of sides)
      for (const t of sides) box(x + s * .39, .36, z + t * .39, .045, .72, .045, metal)
    block(x, z, .89, .89, .76)
    for (const s of sides) {
      const u = x + s * .66
      box(u, .455, z, .45, .035, .47, seat)
      box(u + s * .21, .75, z, .03, .28, .47, seat)
      for (const t of sides) {
        box(u - s * .18, .22, z + t * .181, .025, .44, .025, metal)
        box(u + s * .21, .445, z + t * .181, .025, .89, .025, metal)
      }
      block(u, z, .47, .47, .9)
    }
  }
}
