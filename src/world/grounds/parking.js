import lots from '../../../public/data/lots.json'
import { bounds, inside } from '../../engine/polygons'
import { streetParking } from './streetParking'

// First stall centre, count, direction the front of a parked vehicle faces.
// Paired rows follow aerial imagery. Individual occupied bays are illustrative.
const rows = {
  'South House court': [[211.5,169,5,'N']],
  'Venerable service court': [[241.6,7.4,4,'S']],
  'Parking Lot 11': [
    [-40, -254.4, 10, 'NE'],
    [-41, -248.4, 14, 'S'],
    [-40.24, -237, 12, 'N'],
    [-40.24, -231.4, 12, 'S'],
    [-45, -218.2, 16, 'S'],
  ],
  'Parking Lot 10': [
    [-39, -338.2, 15, 'N'],
    [-46.7, -331, 11, 'W'],
    [-35.6, -328, 13, 'E'],
    [-29.9, -328, 13, 'W'],
    [-17.5, -328, 13, 'E'],
    [-11.8, -328, 13, 'W'],
    [3.6, -331, 15, 'E'],
    [-36, -283.6, 13, 'S'],
  ],
  'Parking Lot 12': [
    [-121, -305.5, 18, 'N'],
    [-112, -295, 12, 'S'],
    [-112, -286, 12, 'N'],
    [-121, -272.4, 19, 'S'],
  ],
  'Parking Lot 14': [
    [-362, -64.7, 9, 'S'],
    [-307, -35.7, 14, 'S'],
  ],
  'Parking Lot 6': [
    [-17, 417, 12, 'W'],
    [-11.4, 417, 12, 'E'],
    [-30, 422, 10, 'W'],
  ],
  "Children's Center": [
    [-31, 385.2, 9, 'N'],
    [-31, 397.8, 9, 'S'],
  ],
  'Lot 7': [
    [278.6, -128, 22, 'W'],
    [292, -127, 21, 'E'],
    [299, -61.5, 16, 'S'],
  ],
  'Undergraduate Admissions Office Lot': [
    [297, -149.7, 16, 'S'],
    [315, -162.6, 10, 'N'],
    [312, -201, 10, 'W'],
  ],
  'Athenaeum Lot': [
    [297, 159, 9, 'W'],
    [311, 167, 6, 'E'],
    [331.3, 158, 9, 'W'],
    [352, 158, 9, 'E'],
  ],
  'HR Parking Lot': [[174, -133, 10, 'N']],
  "Treasurer's Office Lot": [
    [-304.4, 140, 14, 'W'],
    [-288.7, 141, 13, 'E'],
  ],
  'Federal Credit Union Lot': [
    [-305, 68, 7, 'W'],
    [-286, 68, 7, 'E'],
  ],
  'Student Health Center Lot': [[58.15, 246, 9, 'W', .37, 2.35], [18.94, 257, 6, 'W', .064, 2.35]],
  IMSS: [[22.5,-418,6,'E']],
  'Fire Station Lot': [[244.5,-375.3,5,'S']],
  AWS: [[237.1,-350,4,'W']],
  'Alles Lot': [[-138.4,43.1,2,'N']],
  'Facilities service court': [[142,-97.6,4,'E'],[148,-97.6,4,'W'],[167,-101.5,9,'E']],
  'Bechtel Residence Lot': [[128.5, -357.6, 2, 'N']],
  'Avery House Faculty Lot': [[212, -338, 5, 'W']],
  'Synchrotron Lot': [[143.7, 131, 7, 'W']],
}
const directions = {
  N: 0,
  E: Math.PI / 2,
  S: Math.PI,
  W: -Math.PI / 2,
  NE: Math.PI / 4,
}
// Break the end rows at the pedestrian cut-throughs on the lot boundaries.
// Exclude the stall itself so a different occupancy seed cannot block a walk.
function crossing(name, x, z) {
  if (name === 'Parking Lot 12' && z > -274)
    return [-122.45, -115, -81].some(u => Math.abs(u-x)<2.1)
  if (name === 'Parking Lot 10')
    return (z > -286 && Math.abs(x+19.15)<2.1) || (x>0 && Math.abs(z+332)<2.1)
  return name === 'Parking Lot 11' && z > -221 && Math.abs(x+21.3)<2.1
}

export const parks = [...lots,
  ['South House court',[[204,166.1],[231,166.1],[231,176.5],[204,176.5]]],
  ['Venerable service court',[[227,4.4],[253,4.4],[253,10.7],[227,10.7]]],
  ['Facilities service court',[[137,-102.8],[171,-102.8],[171,-74.9],[160,-74.9],[160,-82],[137,-82]]],
].map(([name, ring, ...holes]) => {
  const bays = []
  const covers = (x, z) =>
    inside(ring, x, z) && !holes.some((h) => inside(h, x, z))
  for (const [x0, z0, count, dir, tilt = 0, reach = 2.48] of rows[name] || []) {
    const sideways = dir === 'E' || dir === 'W',
      angle = directions[dir] - tilt
    for (let i = 0; i < count; i++) {
      const k = i * (dir === 'NE' ? 3.65 : 2.76),
        x = sideways ? x0 + Math.sin(tilt) * k : x0 + k,
        z = sideways ? z0 + k : z0
      if (
        ![-1.27, 0, 1.27].every((u) =>
          [-reach, 0, reach].every((v) =>
            covers(
              x + Math.cos(angle) * u - Math.sin(angle) * v,
              z + Math.sin(angle) * u + Math.cos(angle) * v,
            ),
          ),
        )
      )
        continue
      if (!crossing(name, x, z)) bays.push({ x, z, angle })
    }
  }
  return { name, ring, holes, bays, rect: bounds(ring) }
})
const paint = [
  '#e3e2de',
  '#343d44',
  '#e0e2e8',
  '#7f868a',
  '#151e27',
  '#273f56',
  '#994534',
  '#a9aaad',
  '#a8acad',
  '#344e53',
  '#5a5960',
  '#f1eee1',
  '#285580',
  '#c8bdac',
  '#952029',
]
let seed = 593
function rand() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647
}
for (const lot of parks) {
  lot.cars = []
  for (const [i, bay] of lot.bays.entries()) {
    if (lot.bays.length > 12 && i === 1) {
      bay.striped = true
      continue
    }
    if (rand() > 0.635) continue
    const { x, z, angle } = bay
    // Leave the two adjacent directory landings open.
    if (
      (Math.abs(x + 91.4) < 2 && Math.abs(z + 306.3) < 4) ||
      (Math.abs(x + 288.8) < 4 && Math.abs(z - 85.1) < 2)
    )
      continue
    const car = {
      x: x + rand() * 0.13 - 0.065,
      z: z + rand() * 0.19 - 0.095,
      angle: angle + (rand() > 0.78 ? Math.PI : 0) + rand() * 0.056 - 0.028,
      model: Math.floor(rand() * 3),
      paint: paint[Math.floor(rand() * paint.length)],
    }
    bay.car = car
    lot.cars.push(car)
  }
}
// Kerbside cars stand on public streets, outside any lot.
const street = streetParking(paint)
export const streetCars = street.cars
const carHeights = [1.49, 1.77, 1.55]
export function parkingBarrier(x, z, h = 0, pad = 0.27) {
  if (h > 1.97) return false
  return carAt(parks, x, z, h, pad) || carAt(street.cells, x, z, h, pad)
}

// Indexed, not destructured: this runs several times a frame.
function carAt(groups, x, z, h, pad) {
  for (let i = 0; i < groups.length; i++) {
    const { rect, cars } = groups[i]
    if (x < rect[0] - pad || x > rect[2] + pad || z < rect[1] - pad || z > rect[3] + pad) continue
    for (let j = 0; j < cars.length; j++) {
      const { x: a, z: c, angle, model } = cars[j]
      const u = x - a,
        v = z - c
      if (Math.abs(u) > 3.6 || Math.abs(v) > 3.6) continue
      if (h > carHeights[model] + 0.1) continue
      const C = Math.cos(angle),
        S = Math.sin(angle)
      if (
        Math.abs(u * C + v * S) < 0.91 + pad &&
        Math.abs(v * C - u * S) < (model === 2 ? 2 : 2.29) + pad
      )
        return true
    }
  }
  return false
}

// Follow the Facilities driveway around CES, storage and the HR lot.
// Bridge the inset loading pad and stop at the south end of Grounds Ops
// before the driveway continues into the pedestrian area.
export function serviceYard(surfaces) {
  const drive = surfaces.find(([kind, ring]) =>
    kind === 'Driveway' && ring[0][0] === 217.17 && ring[0][1] === -146.18)
  if (!drive) return []
  const ring = drive[1]
  return [
    ...ring.slice(0, 33), ...ring.slice(35, 41),
    [125.02,-105.03],[129.9,-104.57],[129.89,-113.11],[128.83,-113.11],
    [128.82,-120.68],[135.15,-120.68],[135.15,-128.47],[143.06,-128.57],
    [150.68,-128.58],[150.69,-121.57],[151.45,-121.57],[151.48,-102.5],[171,-102.5],
    ...ring.slice(72),
  ]
}

// Share exact outlines and island cutouts with the street curb mask.
export function fillLots(c, color, surfaces) {
  c.fillStyle = color
  // Facilities driveway polygons stop at the sidewalk. Carry each apron to Arden.
  for (const [kind, ring] of surfaces) {
    if (kind !== 'Driveway') continue
    const [x,z] = ring[0]
    // The striped drive south of the tennis courts meets both parking
    // aisles. Its surveyed sides turn around the two planting islands.
    if (x === -40.29 && z === 370.14) pave(ring)
    if (x === 14 && z === 279.37)
      pave([...ring.slice(0,32), [87,231.3], [85,225.7], ...ring.slice(32)])
    if (x === 73.46 && z === 216.63) pave([...ring, [84,216], [83,213]])
  }
  function pave(ring) {
    c.beginPath()
    for (const [x,z] of ring) c.lineTo(x,z)
    c.closePath()
    c.fill()
  }
  c.beginPath()
  for (const [x,z] of serviceYard(surfaces)) c.lineTo(x,z)
  c.closePath()
  c.fill()
  for (const { ring, holes } of parks) {
    c.beginPath()
    for (const path of [ring, ...holes]) {
      path.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
      c.closePath()
    }
    c.fill('evenodd')
  }
}
