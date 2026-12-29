import { campus, neighbors, offsets } from './grid.js'

// Keep the actual simulator links authoritative. The mapped paths affect
// preference, never permission to cross a wall, pool or closed gate.
export function travelCost(paths, area, bike) {
  const { width, height, x: x0, z: z0 } = area
  const cost = new Uint8Array(width * height).fill(bike ? 38 : 32)
  for (const [line, span, kind] of paths) {
    // The cut west of the Athenaeum gate mostly crosses planting bed 75.
    // Leave it passable without giving it the paved walk's discount.
    if (kind === 'footway' && line[0]?.[0] === 267.81 && line[0][1] === 3.66 &&
        line.at(-1)[0] === 272.18 && line.at(-1)[1] === 27.25) continue
    const radius = Math.max(1, span / 2)
    const road = !['footway', 'pedestrian', 'cycleway', 'steps', 'path'].includes(kind)
    const base =
      kind === 'steps'
        ? bike
          ? 23
          : 13
        : road
          ? bike
            ? 14
            : 20
          : bike && kind !== 'cycleway'
            ? 11
            : 10
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        dx = u - x,
        dz = v - z,
        d2 = dx * dx + dz * dz
      const west = Math.max(0, Math.ceil(Math.min(x, u) - radius - x0))
      const east = Math.min(width - 1, Math.floor(Math.max(x, u) + radius - x0))
      const north = Math.max(0, Math.ceil(Math.min(z, v) - radius - z0))
      const south = Math.min(height - 1, Math.floor(Math.max(z, v) + radius - z0))
      for (let b = north; b <= south; b++)
        for (let a = west; a <= east; a++) {
          const wx = a + x0 - x,
            wz = b + z0 - z
          const t = Math.max(0, Math.min(1, (wx * dx + wz * dz) / (d2 || 1)))
          const d = Math.sqrt((wx - t * dx) ** 2 + (wz - t * dz) ** 2)
          if (d > radius) continue
          const k = b * width + a
          const penalty = road ? Math.max(0, radius * 0.68 - d) : Math.max(0, d - 0.52)
          cost[k] = Math.min(cost[k], base + Math.ceil(2 * penalty))
        }
    }
  }
  return cost
}

// An array of packed integer keys avoids allocating a node or a pair on
// each relaxation. The largest possible priority times the grid size is
// still well below Number.MAX_SAFE_INTEGER for the campus.
function push(heap, value) {
  let i = heap.length
  while (i > 0) {
    const parent = (i - 1) >> 1
    if (heap[parent] <= value) break
    heap[i] = heap[parent]
    i = parent
  }
  heap[i] = value
}

function pop(heap) {
  const first = heap[0],
    last = heap.pop()
  if (!heap.length) return first
  let i = 0
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++
    if (heap[child] >= last) break
    heap[i] = heap[child]
    i = child
  }
  heap[i] = last
  return first
}

// Reuse scratch space for reroutes. Multiple starts and finishes let the
// search compare different approaches to a building in one pass.
export function planner(links, paths, area = campus) {
  const { width } = area
  const n = links.length,
    steps = offsets(area)
  const dist = new Uint32Array(n),
    parent = new Uint8Array(n)
  const valid = (k) => Number.isInteger(k) && k >= 0 && k < n
  let mode, cost, mask
  return function find(starts, targets, bike = false, excluded = []) {
    starts = starts.filter(valid)
    targets = targets.filter(valid)
    if (!starts.length || !targets.length) return null
    if (mode !== bike) {
      mask = neighbors(links, area, bike)
      // Room pedestrians use uniform walking cost, keeping the A* lower
      // bound tight without bundling the full campus street data.
      cost = paths ? travelCost(paths, area, bike) : new Uint8Array(n).fill(10)
      mode = bike
    }
    // Live clearance can reject a turn even when both individual edges
    // passed the offline test. Forget exclusions on the next request.
    const saved = []
    for (const [a, b] of excluded) {
      if (!valid(a) || !valid(b)) continue
      const j = steps.indexOf(b - a)
      if (j < 0) continue
      saved.push([a, mask[a]], [b, mask[b]])
      mask[a] &= ~(1 << j)
      mask[b] &= ~(1 << ((j + 4) & 7))
    }
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (const k of targets) {
      const x = k % width,
        z = Math.floor(k / width)
      left = Math.min(x, left)
      right = Math.max(x, right)
      top = Math.min(z, top)
      bottom = Math.max(z, bottom)
    }
    function estimate(k) {
      const x = k % width,
        z = Math.floor(k / width)
      const dx = Math.max(0, left - x, x - right),
        dz = Math.max(0, top - z, z - bottom)
      return 100 * Math.max(dx, dz) + 40 * Math.min(dx, dz)
    }
    const heap = []
    dist.fill(0xffffffff)
    for (const k of starts) {
      dist[k] = 0
      parent[k] = 8
      push(heap, estimate(k) * n + k)
    }
    let end
    while (heap.length) {
      const k = pop(heap) % n
      if (parent[k] & 16) continue
      if (targets.includes(k)) {
        end = k
        break
      }
      parent[k] |= 16
      const m = mask[k]
      for (let j = 0; j < 8; j++) {
        if (!(m & (1 << j))) continue
        const t = k + steps[j]
        if (parent[t] & 16 && dist[t] !== 0xffffffff) continue
        const edge = (cost[k] + cost[t]) * (j % 2 ? 7 : 5)
        const margin = mask[t] === 255 ? 0 : bike ? 98 : 45
        const d = dist[k] + edge + margin
        if (d >= dist[t]) continue
        dist[t] = d
        parent[t] = j
        push(heap, (d + estimate(t)) * n + t)
      }
    }
    for (let i = saved.length - 1; i >= 0; i--) mask[saved[i][0]] = saved[i][1]
    if (end === undefined) return null
    const path = [end]
    while ((parent[end] & 15) !== 8) {
      if (path.length >= n || !valid(end)) return null
      end -= steps[parent[end] & 15]
      path.push(end)
    }
    return path.reverse()
  }
}
