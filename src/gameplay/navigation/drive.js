// Driving guidance along the mapped walks and roads. It never crosses stairs,
// checks the cart's footprint, and leaves the last stretch to be walked.
import { cartHalfLength, cartHalfWidth } from '../cartStops.js'

// Roads before paths, so a cart keeps off narrow walks when it can.
const weight = { service: 1, residential: 1, unclassified: 1, tertiary: 1, secondary: 1.1 }
const walkway = 1.35
const reach = 30 // metres from the cart to the nearest mapped way
const door = 90 // and from the way to a door
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2)

/** Join the mapped lines into one network of vertices. */
export function roadGraph(paths) {
  const nodes = [],
    edges = [],
    index = new Map(),
    segments = []
  const node = ([x, z]) => {
    const k = key(x, z)
    if (!index.has(k)) {
      index.set(k, nodes.length)
      nodes.push([x, z])
      edges.push(new Map())
    }
    return index.get(k)
  }
  const join = (a, b, cost) => {
    if (a === b || edges[a].has(b)) return
    edges[a].set(b, cost)
    edges[b].set(a, cost)
    segments.push([a, b])
  }
  for (const [line, , kind] of paths) {
    if (kind === 'steps') continue
    for (let i = 1; i < line.length; i++) {
      const a = node(line[i - 1]),
        b = node(line[i])
      join(a, b, distance(nodes[a], nodes[b]) * (weight[kind] ?? walkway))
    }
  }
  // A line drawn just short of the walk it meets still meets it.
  const ends = nodes.map((_, i) => i).filter((i) => edges[i].size === 1)
  for (const i of ends) {
    let best,
      near = 3
    for (let j = 0; j < nodes.length; j++) {
      const d = distance(nodes[i], nodes[j])
      if (j !== i && d < near && !edges[i].has(j)) [best, near] = [j, d]
    }
    if (best !== undefined) join(i, best, near * walkway)
  }
  return { nodes, edges, segments }
}

function project([x, z], [a, b], [u, v]) {
  const dx = u - a,
    dz = v - b
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
  return [a + t * dx, b + t * dz]
}

// The closest points of the network to somewhere, one per nearby segment.
function onto(graph, point, within) {
  return graph.segments
    .map(([a, b]) => {
      const at = project(point, graph.nodes[a], graph.nodes[b])
      return { at, a, b, id: a + ':' + b, d: distance(point, at) }
    })
    .filter((s) => s.d <= within)
    .sort((x, y) => x.d - y.d)
}

// Cheapest way from the start points to any finish, skipping known bad legs.
function search(graph, starts, finishes, banned) {
  const cost = new Map(),
    from = new Map(),
    open = []
  const push = (id, c, parent) => {
    if (c >= (cost.get(id) ?? Infinity)) return
    cost.set(id, c)
    from.set(id, parent)
    let i = open.push([c, id]) - 1
    while (i && open[(i - 1) >> 1][0] > c) {
      ;[open[i], open[(i - 1) >> 1]] = [open[(i - 1) >> 1], open[i]]
      i = (i - 1) >> 1
    }
  }
  const pop = () => {
    const top = open[0],
      last = open.pop()
    if (open.length) {
      open[0] = last
      for (let i = 0; ; ) {
        let c = 2 * i + 1
        if (c >= open.length) break
        if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++
        if (open[c][0] >= open[i][0]) break
        ;[open[i], open[c]] = [open[c], open[i]]
        i = c
      }
    }
    return top
  }
  starts.forEach((s, i) => {
    for (const end of [s.a, s.b])
      if (!banned.has(`start ${s.id} ${end}`))
        push(end, s.d + distance(s.at, graph.nodes[end]), -1 - i)
  })
  let best
  // The cart and a door beside the same stretch: straight along it.
  for (const [i, s] of starts.entries())
    for (const [j, f] of finishes.entries())
      if (s.id === f.segment && !banned.has(`direct ${s.id} ${f.id}`)) {
        const total = s.d + distance(s.at, f.at) + f.d * 3
        if (!best || total < best.total) best = { total, start: i, finish: j }
      }
  while (open.length) {
    const [c, id] = pop()
    if (c > cost.get(id)) continue
    if (best && c >= best.total) break
    for (const [j, f] of finishes.entries()) {
      if ((id !== f.a && id !== f.b) || banned.has(`finish ${f.id} ${id}`)) continue
      const total = c + distance(graph.nodes[id], f.at) + f.d * 3
      if (!best || total < best.total) best = { total, id, finish: j }
    }
    for (const [next, step] of graph.edges[id])
      if (!banned.has(id + ' ' + next)) push(next, c + step, id)
  }
  if (!best) return
  if (best.id === undefined) return { ids: [], start: best.start, finish: best.finish }
  const ids = []
  let id = best.id
  for (; id >= 0; id = from.get(id)) ids.unshift(id)
  return { ids, start: -1 - id, finish: best.finish }
}

// Rule out just the leg that was blocked, so the other way round stays open.
function ban(banned, ids, i, start, finish) {
  if (!ids.length) return banned.add(`direct ${start.id} ${finish.id}`)
  if (i === 1) return banned.add(`start ${start.id} ${ids[0]}`)
  if (i === ids.length + 1) return banned.add(`finish ${finish.id} ${ids.at(-1)}`)
  banned.add(ids[i - 2] + ' ' + ids[i - 1]).add(ids[i - 1] + ' ' + ids[i - 2])
}

/**
 * @param {ReturnType<typeof roadGraph>} graph
 * @param {[number,number]} from  the cart
 * @param {{position:[number,number], name?:string}[]} goals  doors or viewpoints
 * @param {(a:number[], b:number[]) => boolean} fits  can the cart go straight a to b
 * @returns {Promise<{line:number[][], goal:object, walk:number, metres:number}|null>}
 */
export async function driveRoute(graph, from, goals, fits, pause = async () => {}) {
  // Pulling onto the way from just beside it is the driver's business; only a
  // longer approach has to be clear end to end.
  const starts = []
  for (const s of onto(graph, from, reach)) {
    if (starts.length === 6) break
    if (s.d >= 2.5) {
      // A collision check is the slow part; let a frame through between them.
      await pause()
      if (!fits(from, s.at)) continue
    }
    starts.push(s)
  }
  const finishes = goals.flatMap((goal, g) =>
    onto(graph, goal.position, door)
      .slice(0, 4)
      .map((s) => ({ ...s, segment: s.id, id: g + ':' + s.id, goal })),
  )
  if (!starts.length || !finishes.length) return null
  const banned = new Set()
  for (let attempt = 0; attempt < 24; attempt++) {
    const found = search(graph, starts, finishes, banned)
    if (!found) return null
    const start = starts[found.start],
      finish = finishes[found.finish]
    const points = [start.at, ...found.ids.map((i) => graph.nodes[i]), finish.at]
    let blocked
    for (let i = 1; i < points.length && blocked === undefined; i++) {
      await pause()
      if (distance(points[i - 1], points[i]) > 0.3 && !fits(points[i - 1], points[i])) blocked = i
    }
    if (blocked !== undefined) {
      ban(banned, found.ids, blocked, start, finish)
      continue
    }
    const line = [from, ...points].filter((p, i, all) => !i || distance(p, all[i - 1]) > 0.3)
    // Already there: a line still has two ends.
    if (line.length < 2) line.push(finish.at)
    let metres = 0
    for (let i = 1; i < line.length; i++) metres += distance(line[i - 1], line[i])
    return { line, goal: finish.goal, walk: finish.d, metres }
  }
  return null
}

/**
 * Whether the cart can go straight from a to b, probed where its own collision
 * test probes. `blocked` pads each point as that test does, and `rolls` says
 * whether its tyres can follow the ground from one pose to the other.
 */
export function cartFits(blocked, margin = 0, rolls = () => true) {
  const side = cartHalfWidth / 2 + margin
  const rows = [-side, 0, side]
  const overhang = cartHalfLength * 0.8 + margin
  // Close enough together that a bollard cannot slip between samples.
  const step = 0.3
  return (a, b) => {
    const d = distance(a, b)
    const fx = (b[0] - a[0]) / (d || 1),
      fz = (b[1] - a[1]) / (d || 1)
    const yaw = Math.atan2(fx, -fz)
    if (!rolls({ x: a[0], z: a[1], yaw }, { x: b[0], z: b[1], yaw })) return false
    // The body hangs over both ends of the drive.
    for (let s = -overhang; ; s += step) {
      const along = Math.min(s, d + overhang)
      for (const side of rows)
        if (blocked(a[0] + fx * along - fz * side, a[1] + fz * along + fx * side)) return false
      if (along === d + overhang) return true
    }
  }
}
