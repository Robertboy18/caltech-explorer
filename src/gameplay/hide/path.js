// Walking routes for the computer players: A* over a one metre grid, checked
// against the same walls, carts and drops as a visitor on foot.
import { passableStep } from '../../motion.js'
import { inArea } from '../../rules/hide.js'

// Metres between the points tried along a straight line.
const fine = 0.2
// The most squares one search opens, and how many at a time, so that a closed
// yard cannot stall a frame.
const budget = 12000,
  slice = 80
// The most grid points one straight line may skip.
const skip = 12

/**
 * @param {{area:{x:number,z:number,r:number}, blocked:(x:number,z:number)=>boolean,
 *   ground:(x:number,z:number)=>number}} c
 */
export function pathfinder({ area, blocked, ground }) {
  const open = new Map(),
    links = new Map()
  const free = (x, z) => inArea(area, x, z) && !blocked(x, z)
  /** Whether a walker can go straight from `a` to `b`. */
  function clear(a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / fine))
    let height = ground(a.x, a.z)
    for (let i = 1; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n
      if (!free(x, z)) return false
      const next = ground(x, z)
      if (!passableStep(height, next) || !passableStep(next, height)) return false
      height = next
    }
    return true
  }

  // Grid squares are counted from the area's centre.
  const keyOf = (i, j) => (i + 128) * 256 + j + 128
  const at = (i, j) => ({ x: area.x + i, z: area.z + j })
  function square(i, j) {
    const key = keyOf(i, j)
    let known = open.get(key)
    if (known === undefined) open.set(key, (known = free(area.x + i, area.z + j)))
    return known
  }
  function linked(i, j, u, v) {
    const a = keyOf(i, j),
      b = keyOf(u, v)
    const key = a < b ? a * 65536 + b : b * 65536 + a
    let known = links.get(key)
    if (known === undefined) links.set(key, (known = clear(at(i, j), at(u, v))))
    return known
  }
  // The squares beside a point which it can be walked to or from.
  function around(point) {
    const list = []
    const i = Math.round(point.x - area.x),
      j = Math.round(point.z - area.z)
    for (let u = i - 1; u <= i + 1; u++)
      for (let v = j - 1; v <= j + 1; v++)
        if (square(u, v) && clear(point, at(u, v))) list.push([u, v])
    return list
  }

  function* search(from, to) {
    const goals = new Set(around(to).map(([i, j]) => keyOf(i, j)))
    if (!goals.size) return null
    const heap = []
    const cost = new Map(),
      came = new Map()
    function push(node) {
      let n = heap.push(node) - 1
      while (n > 0) {
        const up = (n - 1) >> 1
        if (heap[up].rank <= node.rank) break
        heap[n] = heap[up]
        heap[(n = up)] = node
      }
    }
    function pop() {
      const [top] = heap,
        last = heap.pop()
      if (!heap.length) return top
      let n = 0
      for (;;) {
        let low = 2 * n + 1
        if (low >= heap.length) break
        if (heap[low + 1]?.rank < heap[low].rank) low++
        if (heap[low].rank >= last.rank) break
        heap[n] = heap[low]
        n = low
      }
      heap[n] = last
      return top
    }
    const reach = (i, j, walked, parent) => {
      const key = keyOf(i, j)
      if (walked >= (cost.get(key) ?? Infinity)) return
      cost.set(key, walked)
      came.set(key, parent)
      push({ i, j, key, walked, rank: walked + Math.hypot(area.x + i - to.x, area.z + j - to.z) })
    }
    for (const [i, j] of around(from))
      reach(i, j, Math.hypot(area.x + i - from.x, area.z + j - from.z), null)
    for (let opened = 0; heap.length && opened < budget; ) {
      const node = pop()
      if (node.walked > cost.get(node.key)) continue
      if (goals.has(node.key)) {
        const points = [to]
        for (let n = node; n; n = came.get(n.key)) points.unshift(at(n.i, n.j))
        return points
      }
      if (++opened % slice === 0) yield
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          const u = node.i + di,
            v = node.j + dj
          if ((di || dj) && square(u, v) && linked(node.i, node.j, u, v))
            reach(u, v, node.walked + Math.hypot(di, dj), node)
        }
    }
    return null
  }

  // Cut the grid's corners wherever a straight line is as good.
  function pull(from, points) {
    const out = []
    for (let here = from, i = 0; i < points.length; ) {
      let j = i
      while (j + 1 < points.length && j - i < skip && clear(here, points[j + 1])) j++
      out.push((here = points[j]))
      i = j + 1
    }
    return out
  }

  // A search taken a slice at each `next()`. It returns the points to walk
  // through to reach `to`, or null if there is no way.
  function* seek(from, to) {
    const start = { x: from.x, z: from.z },
      goal = { x: to.x, z: to.z }
    if (!free(goal.x, goal.z)) return null
    if (clear(start, goal)) return [goal]
    const points = yield* search(start, goal)
    return points && pull(start, points)
  }

  return {
    free,
    clear,
    seek,
    /** The whole search at once. */
    path(from, to) {
      const job = seek(from, to)
      let step = job.next()
      while (!step.done) step = job.next()
      return step.value
    },
    /** The closest place to stand, looking outward from a point. */
    nearest(x, z, reach = 30) {
      if (free(x, z)) return { x, z }
      for (let r = 0.5; r <= reach; r += 0.5)
        for (let n = 0; n < 16; n++) {
          const q = { x: x + r * Math.cos((n * Math.PI) / 8), z: z + r * Math.sin((n * Math.PI) / 8) }
          if (free(q.x, q.z)) return q
        }
      return null
    },
  }
}
