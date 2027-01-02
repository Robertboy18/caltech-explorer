import { libraryGoal } from '../world/fairchild/fairchildPlan'
import { distance, lengthOf } from './journey.js'

const targets = {
  '051': ['Order counter', 3.48, -4.47, Math.PI],
  '052': ['Serving line', 2.438, 1.16],
  '032': ['North windows', -5.87, -5.36],
  '003': ['Center court', 0, 12.8],
  '017': ['Atrium landing', 2.61, -11.69],
  '074': ['Lecture boards', 0.03, -3.9],
  '091': ['Orchestra aisle', -2.5, -6.89],
}

export function indoorTarget(code, order, level) {
  if (code === '043') return libraryGoal(level)
  const target =
    code === '051' && order ? ['Pickup counter', 0.32, 1.17, Math.PI / 2] : targets[code]
  if (target) return { name: target[0], position: target.slice(1, 3), face: target[3] }
}

function free(room, x, z) {
  if (room.blocked(x, z)) return false
  const p = { x, z }
  if (room.exitTo?.(p) || room.leaveAt?.(p) || room.exitGap?.(p) < 0.56) return false
  if (!room.exitTo && !room.leaveAt && z > room.exit && Math.abs(x) < 1.2) return false
  return true
}

// Walk each proposed chord in the same axis order as the room controller.
// A cell may fit a point while the furniture between two cells blocks it.
export function acrossRoom(room, a, b, margin = 0) {
  const steps = Math.max(1, Math.ceil(distance(a, b) / Math.min(0.1, room.maxStride ?? 0.1)))
  let z = a[1]
  for (let i = 1; i <= steps; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / steps
    const next = a[1] + ((b[1] - a[1]) * i) / steps
    if (!free(room, x, z) || !free(room, x, next)) return false
    if (
      margin &&
      (room.blocked(x - margin, next) ||
        room.blocked(x + margin, next) ||
        room.blocked(x, next - margin) ||
        room.blocked(x, next + margin))
    )
      return false
    z = next
  }
  return true
}

export function roomPath(room, from, goal) {
  const to = goal.position
  if (!free(room, ...to) || !free(room, ...from)) return null
  const result = (line) => ({ line, goal, indoor: true, bike: false, metres: lengthOf(line) })
  if (acrossRoom(room, from, to, 0.095)) return result([from, to])
  // Only rooms with verified targets use this bounded, local search. Cells
  // are 25 cm across so the search can turn between the queue and chairs.
  // The reading room and seminar tables can be more than 30 m apart.
  // Center the same bounded search between the endpoints, keeping its
  // grid anchored at the visitor so walking the first chord stays exact.
  const width = 241
  const half = (width - 1) / 2
  const left = half - Math.round((to[0] - from[0]) * 2)
  const top = half - Math.round((to[1] - from[1]) * 2)
  if (Math.min(left, top) <= 0 || Math.max(left, top) >= width - 1) return null
  const center = left + top * width
  const parent = new Int32Array(width * width)
  const queue = new Int32Array(parent.length)
  const point = (k) => [
    from[0] + ((k % width) - left) * 0.25,
    from[1] + (Math.floor(k / width) - top) * 0.25,
  ]
  const steps = [1, -1, width, -width]
  parent[center] = -1
  queue[0] = center
  let count = 1
  for (let i = 0; i < count; i++) {
    const k = queue[i],
      p = point(k)
    if (distance(p, to) < 0.4 && acrossRoom(room, p, to)) {
      const points = [to]
      for (let j = k; j !== -1; j = parent[j]) points.push(point(j))
      const line = [from]
      for (let j = points.length - 1; j > 0; ) {
        let a = 0
        while (a < j - 1 && !acrossRoom(room, points[j], points[a], 0.095)) a++
        line.push(points[a])
        j = a
      }
      return result(line)
    }
    if (k % width === 0 || k % width === width - 1 || k < width || k >= parent.length - width)
      continue
    for (const step of steps) {
      const j = k + step
      if (parent[j] || !acrossRoom(room, p, point(j))) continue
      parent[j] = k
      queue[count++] = j
    }
  }
  return null
}
