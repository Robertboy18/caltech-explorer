// Kerbside parking on the three public streets along the campus. The walking
// tour EKd2U2vM5dw shows north Wilson nearly bumper to bumper (540 and
// 3060 s), with looser rows on California (2400–2520 s) and Holliston
// (1200 s). Which stalls are taken is illustrative, as in the lots. Kerbs
// follow the surveyed asphalt. Drive mouths and crossings are read off the
// same map; the lengths kept clear beside them are estimates.
import { california, northWilson } from './roadMarkings'

// [station, coordinate...] rows, interpolated along the station.
function along(table, t, column) {
  let i = 1
  while (i < table.length - 1 && table[i][0] < t) i++
  const a = table[i - 1],
    b = table[i]
  const f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))
  return a[column] + f * (b[column] - a[column])
}

// [z, west kerb, east kerb]
const wilson = [
  ...northWilson.curbs,
  [213, -253, -236.2], [255, -252.95, -236.2], [261, -252.9, -239.5],
  [350, -252.6, -239.2], [360, -250.9, -239.1], [560, -250, -238.4],
]
const holliston = [[-390, 220, 229.1], [-30, 222.6, 231.7]]
// Half the asphalt, either side of the boulevard's middle.
const boulevard = 7.6

const northSouth = (table, column) => (z) => [along(table, z, column), z]
const eastWest = (side) => (x) => [x, along(california.axis, x, 1) + side * boulevard]

// heading is +1 where traffic runs towards larger stations, which puts each
// car's kerb on its right. Gaps are stretches of kerb that stay empty:
// junctions, crosswalks, drives, service lanes and mapped paths. Arrivals are
// the stations where a tour or the directory sets a visitor down at the kerb.
const wilsonRow = { street: 'Wilson', from: -338, to: 520, fill: 0.8, pitch: 5.7 }
const californiaRow = { street: 'California', from: -222, to: 345, fill: 0.42, pitch: 6.2 }
const hollistonRow = { street: 'Holliston', from: -392, to: -34, fill: 0.55, pitch: 6 }
const rows = [
  {
    ...wilsonRow, kerb: northSouth(wilson, 1), heading: 1,
    arrivals: [496.5],
    gaps: [[-309, -302], [-292, -286], [-259, -251], [-247, -240], [-182, -176],
      [-75, -62], [-32, -2], [39, 50], [63, 69], [92, 98], [132, 137], [156, 163],
      [168, 228], [235, 240], [313, 318], [347, 364]],
  },
  {
    ...wilsonRow, kerb: northSouth(wilson, 2), heading: -1,
    // South of California the mapped sidewalk runs right beside this kerb.
    // These cars stand further out and leave its walkers their width.
    spare: (z) => (z > 213 ? 0.22 : 0),
    arrivals: [-86.4],
    gaps: [[-303, -295], [-265, -262], [-126, -118], [-30, -3], [13, 16], [47, 64],
      [73, 76], [90, 93], [106, 109], [124, 134], [168, 228], [244, 266], [389, 392],
      [451, 461]],
  },
  {
    ...californiaRow, kerb: eastWest(-1), heading: -1,
    gaps: [[-143, -138], [-112, -107], [-62, -22], [30, 43], [68, 98], [138, 148],
      [205, 211], [223, 229], [285, 288], [317, 325], [360, 363]],
  },
  {
    ...californiaRow, kerb: eastWest(1), heading: 1,
    arrivals: [-195.3, -186.6],
    gaps: [[-134, -123], [-62, -22], [68, 98]],
  },
  {
    ...hollistonRow, kerb: northSouth(holliston, 1), heading: 1,
    gaps: [[-354, -327], [-282, -242], [-148, -134]],
  },
  {
    ...hollistonRow, kerb: northSouth(holliston, 2), heading: -1,
    arrivals: [-176.2, -101],
    gaps: [[-371, -363], [-295, -240], [-202, -190], [-143, -136]],
  },
]

// Room left at each end of a gap, and from the kerb to the middle of a car.
const clear = 0.8,
  inset = 1.18,
  cell = 40

/**
 * The parked cars, and the same cars gathered into cells with their bounds for
 * quick collision checks.
 * @param {string[]} paints body colours to draw from
 */
export function streetParking(paints) {
  let seed = 1931
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cars = [],
    cells = new Map()
  for (const { street, kerb, heading, from, to, fill, pitch, gaps, spare, arrivals } of rows) {
    const empty = [...gaps, ...(arrivals ?? []).map((s) => [s - 2, s + 2])]
    for (let t = from + 3; t <= to - 3; t += pitch) {
      // Draw every number for every stall, so moving a gap moves no other car.
      const station = t + (rand() - 0.5) * 0.5
      const taken = rand() < fill
      const model = Math.floor(rand() * 3)
      const paint = paints[Math.floor(rand() * paints.length)]
      const drift = (rand() - 0.5) * 0.14
      const reach = (model === 2 ? 2 : 2.29) + clear
      if (!taken || empty.some(([a, b]) => station + reach > a && station - reach < b)) continue
      const [x, z] = kerb(station),
        [u, v] = kerb(station - 0.5),
        [w, y] = kerb(station + 0.5)
      const length = Math.hypot(w - u, y - v)
      const fx = (heading * (w - u)) / length,
        fz = (heading * (y - v)) / length
      const out = inset + drift + (spare?.(station) ?? 0)
      // The kerb lies to the right of a car facing (fx, fz).
      const car = {
        street,
        x: x + fz * out,
        z: z - fx * out,
        angle: Math.atan2(fx, -fz),
        model,
        paint,
      }
      cars.push(car)
      const key = Math.floor(car.x / cell) + ',' + Math.floor(car.z / cell)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(car)
    }
  }
  return {
    cars,
    cells: [...cells.values()].map((group) => {
      const xs = group.map((car) => car.x),
        zs = group.map((car) => car.z)
      return {
        cars: group,
        rect: [Math.min(...xs) - 2.3, Math.min(...zs) - 2.3, Math.max(...xs) + 2.3, Math.max(...zs) + 2.3],
      }
    }),
  }
}
