import { stageLip as lip } from '../../gameplay/roomRules.js'
import { ramoDoors } from './ramoPlan.js'

// Trace of the numbered Caltech plan. Rows sit on arcs with a common
// radius, translated up the rake. Use arc length for both aisles, so the
// far ends of the wings keep the same clearances as the centre section.
const rows = 'DEFGHJKLMNPRSTU'
const wings = [3, 3, 4, 5, 6, 7, 6, 6, 7, 7, 8, 7, 6, 6, 0]
const seatWidth = 0.493
const centerEdge = 7 * seatWidth,
  wingEdge = centerEdge + 1.26
const radius = 21.4,
  step = 0.844,
  rise = 0.204,
  first = -1.87
const sag = (x) => Math.sqrt(radius * radius - x * x) - radius
const arc = (s) => radius * Math.sin(s / radius)
const aisle = arc((centerEdge + wingEdge) / 2)
const blockEdge = arc(centerEdge),
  wingStart = arc(wingEdge)
const tier = (i) => first + i * step - 0.59
const last = rows.length - 1
const wall = [
  [-9.2, 6.09],
  [-6.72, 5.68],
  [-3.56, 6.36],
  [-1.76, 7.01],
  [-0.66, 7.59],
  [0.08, 8.26],
  [0.6, 8.98],
  [1.83, 8.52],
  [2.83, 8.47],
  [4.03, 8.59],
  [5.42, 9.14],
  [6.98, 8.38],
  [8.45, 8.08],
  [9.91, 8.16],
  [10.96, 5.12],
]
function halfWidth(z) {
  for (let i = 1; i < wall.length; i++) {
    const [a, l] = wall[i - 1],
      [b, r] = wall[i]
    if (z <= b) return l + ((r - l) * (z - a)) / (b - a)
  }
  return 5.12
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

export function ramoFloor(x, z) {
  // Blend just around risers. The level part of a tread remains level.
  const q = (z - sag(x) - tier(0)) / step
  const i = clamp(Math.round(q), 1, last)
  const t = clamp(0.5 + (q - i) * 2.84, 0, 1)
  return (i - 1 + t * t * (3 - 2 * t)) * rise
}

export function ramoLanding(east) {
  const { x, z, yaw } = ramoDoors[east ? 1 : 0]
  return { x, z, yaw, pitch: -0.06 }
}

export function housePlan() {
  const chairs = [],
    banks = []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i],
      right = wings[i],
      left = row === 'P' ? right - 1 : right
    const items = []
    function chair(s, number, ends) {
      const x = arc(s),
        z = first + i * step + sag(x),
        y = i * rise
      const seat = { id: row + number, x, y, z, angle: s / radius, ends }
      chairs.push(seat)
      items.push(seat)
    }
    for (let j = 0; j < 14; j++)
      chair((6.5 - j) * seatWidth, j + 101, j === 0 ? 1 : j === 13 ? -1 : 0)
    for (const side of [-1, 1]) {
      const count = side < 0 ? left : right
      for (let j = 0; j < count; j++)
        chair(
          side * (wingEdge + (j + 0.5) * seatWidth),
          j * 2 + (side < 0 ? 1 : 2),
          j === 0 ? -side : j === count - 1 ? side : 0,
        )
    }
    banks.push({
      items,
      left: arc(wingEdge + left * seatWidth),
      right: arc(wingEdge + right * seatWidth),
    })
  }
  function blocked(x, z) {
    const u = Math.abs(x)
    if (z < lip(x) + 0.17 || z > 12.11 || u > halfWidth(z) - 0.19) return true
    if (z > 10.27 && (u < 3.48 || (u > 4.73 && z > 10.77))) return true
    const station = z - sag(x)
    const i = Math.round((station - first - 0.03) / step)
    const bank = banks[i]
    if (!bank || Math.abs(station - first - i * step - 0.03) > 0.303) return false
    return (
      u < blockEdge + 0.15 ||
      (i < last && u > wingStart - 0.15 && u < (x < 0 ? bank.left : bank.right) + 0.15)
    )
  }
  let seat
  function stand() {
    seat = undefined
  }
  const seating = {
    seats: chairs,
    stand,
    get seat() {
      return seat
    },
    action({ x, z }) {
      if (seat) return ['Stand up', stand]
      const i = Math.floor((z - sag(x) - tier(0)) / step)
      if (!banks[i]) return
      let best,
        dist = 0.94
      for (const c of banks[i].items) {
        const d = Math.hypot(x - c.x, z - c.z)
        if (d < dist) {
          dist = d
          best = c
        }
      }
      if (!best) return
      const { x: u, y, z: v, id } = best
      return [
        'Sit · ' + id,
        () => {
          seat = {
            id,
            x: u,
            y: y + 1.18,
            z: v,
            yaw: Math.atan2(-u, v + 6.2),
            pitch: Math.atan2(0.25 - y, Math.hypot(u, v + 6.2)),
          }
        },
        best,
      ]
    },
  }
  return {
    chairs,
    banks,
    sag,
    lip,
    tier,
    wall,
    blockEdge,
    wingStart,
    rise,
    seatWidth,
    aisle,
    blocked,
    eyeHeight: (x, z) => 1.66 + ramoFloor(x, z),
    seating,
    maxStride: 0.067,
    spawn: { x: -aisle, z: 10.62 },
    eastSpawn: { x: aisle, z: 10.62 },
    exitTo({ x, z }) {
      if (z > 11.49 && Math.abs(Math.abs(x) - aisle) < 0.68) {
        const door = ramoLanding(x > 0)
        // Leave towards the plaza rather than the opposite wall of the recess.
        return { ...door, yaw: Math.PI + door.yaw * 0.3 }
      }
    },
  }
}
