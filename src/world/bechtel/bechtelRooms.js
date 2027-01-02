import { furnitureFeet } from '../../interiors/furnitureShade'
import { armchair } from './bechtelChair'
import { bench, chair, table } from '../../interiors/roomFurniture'
import { roundSet, sides, steel } from '../../interiors/roomDetails'
import { painted } from '../../interiors/roomKit'
import { bed, coffeeTable, daylight, desk, door, lounge, pantry, partition, plaster, strip, studyTable, timber, wardrobe } from './bechtelFixtures'
import { suiteCarpet, suiteCeiling } from './suiteFinishes'
import { commons, hexRug } from './bechtelCommons'

// Index 0 remains the dining pavilion. Indices 4–8 are sample layouts, not
// extra floors. See docs/bechtel-residence.md for the source and estimates.
const pi = Math.PI
const bay = 2.52, depth = 3.76, hall = 1.64
const floor = '#a8a39a'
export const bechtelDoorX = { 1: 0, 2: 0, 3: 0, 4: -0.87, 5: -5.88, 6: 3.89, 7: -1.72, 8: -0.69 }

function entrance(k, index, yaw) {
  const x = bechtelDoorX[index]
  const frame = k.fixture(x, k.d - 0.05, pi)
  door(frame, 0, 0, 1.15)
  frame.panel(0, 2.34, 0.068, 0.52, 0.19, painted(256, 96, c => {
    c.fillStyle = '#20554a'
    c.fillRect(0, 0, 256, 96)
    c.fillStyle = '#f7ffef'
    c.font = 'bold 70px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', 128, 74)
  }))
  // Aim past the single's wardrobe and into the aisle beside the
  // twelve-bedroom core. Both approaches still have a clear exit.
  const spawn = { x, z: k.d - 1.05, yaw, pitch: -0.085 }
  if (index === 4) Object.assign(spawn, { x: -0.196, z: 0.26, pitch: -0.228 })
  if (index === 8) Object.assign(spawn, { x: -1.055, z: k.d - 0.78 })
  return {
    customDoor: true,
    carpet: index >= 5,
    spawn,
    exitZone: [x, k.d - 0.53, 0.55],
    leaveAt: p => p.z > k.d - 0.53 && Math.abs(p.x - x) < 0.55,
    paint(c) {
      if (index === 1) hexRug(c)
      if (index >= 5) suiteCarpet(c,k)
      if (index === 4) {
        c.fillStyle = '#797975a6'
        c.fillRect(-k.w, -k.d, 2 * k.w, 2 * k.d)
      }
      furnitureFeet(c, k.assembly)
    },
  }
}

function bedroom(k, window, x, z, yaw, side, last) {
  const f = k.fixture(x, z, yaw)
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const room = (u, v, a) => [x + u * c + v * s, z - u * s + v * c, yaw + a]
  partition(f, -bay / 2, depth / 2, 0.107, depth, k.h)
  if (last) partition(f, bay / 2, depth / 2, 0.107, depth, k.h)
  // The paired plan reverses the study area and built-in on alternating bays.
  partition(f, -side * 0.711, depth, 1.08, 0.126, k.h)
  partition(f, side * 1.128, depth, 0.228, 0.126, k.h)
  f.box(0, (k.h + 2.15) / 2, depth, bay, k.h - 2.15, 0.126, plaster)
  for (const edge of [-0.17, 1.01])
    f.box(side * edge, 1.077, depth, 0.059, 2.155, 0.17, steel)
  f.box(side * 0.42, 2.15, depth, 1.241, 0.064, 0.17, steel)
  f.box(-side * 0.97, 1.42, depth + 0.073, 0.182, 0.113, 0.024, steel)
  f.box(-side * 0.97, 1.42, depth + 0.089, 0.125, 0.018, 0.016, timber)
  wardrobe(f, -side * 0.739, depth - 0.39)
  bed(k.fixture(...room(0, 0.702, 0)))
  desk(k, ...room(side * 0.885, 1.994, -side * pi / 2))
  // The two lights of a 1.78 m exterior bay serve adjacent bedrooms.
  // The desk-side partition separates them in Housing's suite plans.
  window(f, side * 0.706, 0.89, 0.95)
  strip(f, 0, 1.885, k.h)
}

function single(k, window) {
  const f = k.fixture(0, -k.d, 0)
  // B13 photo: bed to the left of the desk. Board form seams and ties
  // remain visible beside the tall, narrow window.
  f.box(-0.58, k.h / 2, 0.013, 2.172, k.h, 0.022, '#b1a89a')
  for (const y of [0.79, 1.77, 2.7]) {
    f.box(-0.58, y, 0.026, 2.172, 0.012, 0.008, '#827a6e')
    for (const x of [-1.32, -0.12]) f.drum(x, y + 0.071, 0.026, 0.033, 0.01, 0.033, '#847864', 'matte', 0, pi / 2)
  }
  window(f, 1.085, 0.89, 0.95)
  bed(k.fixture(-1.027, -k.d + 1.218, pi / 2))
  desk(k, 0.88, -k.d + 0.565, 0)
  wardrobe(k, 1.207, 0.392)
  strip(k, 0.04, -0.795, k.h)
  strip(k, -0.87, 1.584, k.h, 0.825)
  partition(k, 0.037, 1.876, 0.126, 2.108, k.h)
  partition(k, 0.861, 0.822, 1.645, 0.124, k.h)
  door(k.fixture(-0.031, 1.856, -pi / 2), 0, 0, 0.89)
}

// The utility cores are closed doors. Preserve the open washbasin recesses
// rather than extending a solid wall all the way along the corridor.
// Basin and door centers are estimates from the Housing plans.
function utilities(k, from, to, basin, doors) {
  const f = k.fixture(basin, -k.d + depth + hall, pi)
  for (const [a, b] of [[from, basin - 1.025], [basin + 1.025, to]])
    partition(f, basin - (a + b) / 2, -0.94, b - a, 1.88, k.h)
  // A leaf close to the end of its core narrows to stay on the wall.
  for (const x of doors)
    door(f, basin - x, 0.038, Math.min(0.934, 2 * Math.min(x - from, to - x) - 0.022))
  partition(f, 0, -1.283, 2.05, 1.19, k.h)
  f.solid(0, -0.384, 2.042, 0.604)
  f.box(0, 0.805, -0.383, 2.048, 0.074, 0.608, '#e3ddd8')
  f.box(0, 1.494, -0.662, 1.934, 0.837, 0.043, '#879592', 'metal')
  f.box(0, 1.968, -0.611, 1.927, 0.064, 0.107, '#fff5da', 'light')
  for (const side of sides) {
    const x = side * 0.49
    f.oval(x, 0.821, -0.313, 0.535, 0.096, 0.341, '#bdbeb9')
    f.drum(x, 0.909, -0.534, 0.04, 0.211, 0.04, steel, 'metal')
    f.box(x, 1.003, -0.458, 0.042, 0.04, 0.173, steel, 'metal')
  }
}

// A utility core without a washing recess: a solid front with one closed door.
function closedFront(k, from, to, doorX) {
  const front = -k.d + depth + hall
  partition(k, (from + to) / 2, front + 0.94, to - from, 1.88, k.h)
  door(k.fixture(doorX, front, pi), 0, 0.038, 0.934)
}

// A closed leaf on the end wall, facing down the hall. Side is the sign of x.
function hallEnd(k, side) {
  door(k.fixture(side * (k.w - 0.05), -k.d + depth + hall / 2, -side * pi / 2), 0, 0, 0.934)
}

function linearSuite(k, window, beds) {
  const left = beds === 4 ? 0 : 4
  const right = beds - left
  const a = -k.w + left * bay, b = k.w - right * bay
  const center = (a + b) / 2
  for (const [start, count] of [[-k.w, left], [b, right]]) {
    for (let i = 0; i < count; i++) {
      bedroom(k, window, start + bay * (i + 0.5), -k.d, 0, i % 2 === 0 ? 1 : -1, i === count - 1)
    }
  }
  // Housing's six- and eight-bed plans leave concrete returns wider
  // than the usual jamb. Scale the opening by the adjacent bedroom pitch.
  const glass = beds === 6 ? 2.84 : beds === 8 ? 3.93 : b - a - 0.47
  window(k.fixture(center, -k.d, 0), 0, glass, 0.703, true, beds === 8)
  const [leftWall,rightWall] = beds===4 ? [-k.w,-2.049] : beds===6 ? [-.203,4.743] : [-2.57,3.234]
  suiteCeiling(k,leftWall,rightWall,.06,k.d,center,b-a)
  for (let x = -k.w + 1.4; x < k.w; x += 3.25)
    if (x < leftWall-.61 || x > rightWall+.61) strip(k, x, 0.89, k.h)
  if (beds === 4) {
    bench(k, center, -2.9, 2.24, 0, '#48627c', 3)
    coffeeTable(k, center, -1.279)
    armchair(k, center - 0.899, -0.412, 0.88, pi * 0.82)
    roundSet(k, center + 0.561, 2.049, 1.08, 4, '#475658', '#d7b080')
    utilities(k, -2.049, k.w, 1.6, [0, 3.2, 5.95])
    pantry(k.fixture(-2.05, 2.687, -pi / 2))
  } else {
    // The published 8-bed example has the long sofa on the left.
    const start = k.seats.length
    lounge(k, center, -1.917, beds === 8 ? -1 : 1)
    if (beds === 6) {
      // The end bedrooms share walls with both sides of the lounge.
      const approach = [a, -k.d, b, k.d]
      for (let i = start; i < k.seats.length; i++) k.seats[i].approach = approach
    }
    const edge = beds === 6 ? -0.203 : 3.234
    if (beds === 6) {
      // One double basin in the left washing area, centered near x = -4.08
      // (estimate), with closed fronts at the far left and right of entry.
      const from = 2 * -4.08 - edge
      closedFront(k, -k.w, from, (from - k.w) / 2)
      utilities(k, from, edge, -4.08, [-6.531, -1.629])
      closedFront(k, 4.743, k.w, 8.1)
      hallEnd(k, 1)
      pantry(k.fixture(edge, 2.69, pi / 2))
      table(k, 2.114, 2.442, 0.814, 1.934, 0.75, timber)
      for (const s of sides) for (const z of [1.8, 2.44, 3.08])
        chair(k, 2.114 + s * 0.749, z, -s * pi / 2, steel)
    } else {
      utilities(k, -k.w, -2.57, -8.045, [-9.6, -6.49, -3.56])
      utilities(k, edge, k.w, 8.005, [3.64, 6.44, 9.57])
      for (const side of sides) hallEnd(k, side)
      pantry(k.fixture(edge, 2.69, -pi / 2))
      table(k, 0.287, 2.127, 1.392, 1.392, 0.75, timber)
      for (const s of sides) for (const t of sides) {
        chair(k, 0.287 + s * 0.367, 2.127 + t * 0.975, t < 0 ? 0 : pi, steel)
        chair(k, 0.287 + t * 0.975, 2.127 + s * 0.367, -t * pi / 2, steel)
      }
    }
  }
}

function doubleLoadedSuite(k, window) {
  // Rotate the twelve-person plan so its entrance also faces +z. Bedrooms
  // line both long walls. Two aisles run around the four central bathrooms.
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * bay * side
      bedroom(k, window, side * k.w, z, -side * pi / 2, i % 2 === 0 ? 1 : -1, i === 5)
    }
    for (const z of [0.066, 3.239, 6.412]) strip(k, side * 2.753, z, k.h)
  }
  partition(k, 0, 2.055, 3.958, 6.353, k.h)
  for (const s of sides) {
    const side = k.fixture(s * 1.989, 2.055, s * pi / 2)
    // Housing plan openings sit 57 px apart, about 1.10–1.24 m (estimate).
    for (const u of [-0.59, 0.59]) door(side, u, 0.028, 0.97)
  }
  pantry(k.fixture(0.13, -1.13, pi))
  // Three four-place tops abut in the plan, preserving the seat pitch.
  for (const x of [-1.44, 0, 1.44]) studyTable(k, x, -3.267, 2)
  suiteCeiling(k,-k.w+depth,k.w-depth,-4.465,-1.13,0,2*(k.w-depth))
  window(k.fixture(0, -k.d, 0), 0, 5.518, 0.703, true)
  bench(k, 0.416, -6.946, 2.496, 0, '#48627c', 3)
  bench(k, 1.993, -6.344, 1.978, -pi / 2, '#48627c', 2)
  armchair(k, -1.336, -5.239, 0.923, pi * 0.676)
  coffeeTable(k, 0.115, -5.366)
  bench(k, 2.431, 7.107, 0.918, -pi * 0.78, '#786759', 1)
  table(k, 1.4, 6.985, 0.746, 0.746, 0.434, '#cfa869', true)
}

function space(index, name, w, d, yaw, layout) {
  return ['Bechtel · ' + name, w, d, index < 4 ? 3.08 : 2.84, k => {
    layout(k, daylight(k, index >= 5, index))
    return entrance(k, index, yaw)
  }, index === 4 ? '#888884' : floor]
}

export const bechtelSpaces = {
  1: space(1, 'First floor commons', 7.5, 6, 0, (k, window) => commons(k, window, 1)),
  2: space(2, 'Second floor lounges', 11.5, 6, -0.15, (k, window) => commons(k, window, 2)),
  3: space(3, 'Third floor kitchen and study', 5.5, 5, 0, (k, window) => commons(k, window, 3)),
  4: space(4, 'Sample single', 1.68, 2.93, 0.078, single),
  5: space(5, 'Sample 4-bedroom suite', 6.6, 3.7, 0.342, (k, window) => linearSuite(k, window, 4)),
  6: space(6, 'Sample 6-bedroom suite', 9.7, 3.7, -0.42, (k, window) => linearSuite(k, window, 6)),
  7: space(7, 'Sample 8-bedroom suite', 12.48, 3.7, 0.315, (k, window) => linearSuite(k, window, 8)),
  8: space(8, 'Sample 12-bedroom suite', 7.4, 7.85, -1.063, doubleLoadedSuite),
}
