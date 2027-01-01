// What only the built campus can tell about a piece of cover: windows, doors of
// glass, signs, seats and other solids it must not hide or bump, and the walking
// directions it must not cross. Run against a world built without any cover.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import * as T from 'three'
import { footprint, fromPiece, fromSegment, fromSolids } from './hide-rules.mjs'

const signs = /lettering|numbers|sign/i

async function panes(world) {
  const { isWindow } = await world.load('materials/glazing.js')
  const out = [],
    p = new T.Vector3()
  world.scene.traverse((mesh) => {
    const glazing = mesh.isMesh && mesh.geometry.attributes.glazing
    if (!glazing) return
    const { position } = mesh.geometry.attributes,
      index = mesh.geometry.index?.array,
      total = index?.length ?? position.count,
      start = mesh.geometry.drawRange.start,
      end = Math.min(total, start + mesh.geometry.drawRange.count)
    for (let t = start; t + 2 < end; t += 3) {
      if (!isWindow(glazing.getX(index ? index[t] : t))) continue
      let x = 0, z = 0, low = Infinity, high = -Infinity
      const points = []
      for (let v = 0; v < 3; v++) {
        p.fromBufferAttribute(position, index ? index[t + v] : t + v).applyMatrix4(mesh.matrixWorld)
        x += p.x / 3
        z += p.z / 3
        low = Math.min(low, p.y)
        high = Math.max(high, p.y)
        points.push([p.x, p.z])
      }
      out.push({ x, z, low, high, points: [...points, [x, z]] })
    }
  })
  return out
}

function lettering(world) {
  const out = [],
    box = new T.Box3()
  world.scene.traverse((mesh) => {
    if (!mesh.isMesh || !(signs.test(mesh.name) || mesh.material.map?.isCanvasTexture && mesh.material !== world.groundMaterial)) return
    if (mesh.isInstancedMesh) return
    box.setFromObject(mesh)
    if (box.max.x - box.min.x < 12 && box.max.z - box.min.z < 12) out.push(box.clone())
  })
  return out
}

// Points gathered into 4 m squares.
function squares(items, at) {
  const cells = new Map()
  for (const item of items)
    for (const [x, z] of at(item)) {
      const key = Math.floor(x / 4) + ',' + Math.floor(z / 4)
      if (!cells.has(key)) cells.set(key, new Set())
      cells.get(key).add(item)
    }
  return (x, z, reach) => {
    const out = new Set()
    for (let i = Math.floor((x - reach) / 4); i <= Math.floor((x + reach) / 4); i++)
      for (let j = Math.floor((z - reach) / 4); j <= Math.floor((z + reach) / 4); j++)
        for (const item of cells.get(i + ',' + j) ?? []) out.add(item)
    return out
  }
}

/** Glazed doors: panes that reach the ground. */
export async function worldFeatures(world) {
  const glass = await panes(world),
    doors = []
  for (const pane of glass)
    if (pane.low - world.ground(pane.x, pane.z) < 0.4 && pane.low - world.ground(pane.x, pane.z) > -0.6 && pane.high - pane.low > 1.6)
      doors.push([pane.x, pane.z])
  return { glass: squares(glass, (p) => p.points), doors, signs: lettering(world) }
}

/** @returns {(piece: object) => string[]} what a built campus has against a piece */
export function worldJudge(world, features) {
  const { ground, buildingAt, data } = world
  const houses = data.buildings.map((o) => o.p)
  const seats = [...ground.benches, ...ground.chairs]
  return (piece) => {
    const wrong = new Set(),
      points = footprint(piece),
      levels = points.map(([x, z]) => ground(x, z)),
      low = Math.min(...levels),
      top = ground(piece.x, piece.z) + piece.height,
      reach = piece.length / 2 + piece.depth / 2
    if (Math.max(...levels) - low > 0.5) wrong.add('on a slope')
    for (const [i, [x, z]] of points.entries()) {
      const g = levels[i]
      if (buildingAt(x, z, g + 1) || buildingAt.roofContact?.(x, z, g + 0.3, g + 4) !== undefined)
        wrong.add('under a building')
    }
    // It may grow up against what is there, never through it.
    for (const [x, z] of footprint(piece, 0, 0.15))
      if (fromSolids(piece, x, z) < 0.15 && ground.contacts.hits(x, z, 0.05, ground(x, z) + 0.12, ground(x, z) + 2.4)) wrong.add('overlaps something solid')
    for (const [x, z] of footprint(piece, 0.25))
      if (world.wet(x, z, 0.2) || ground.railBlocked?.(x, z, 0.2)) wrong.add('at water or a rail')
    for (const pane of features.glass(piece.x, piece.z, reach + 2.2))
      if (pane.low < top - 0.25 && pane.high > low + 0.2 && pane.points.some(([x, z]) => fromPiece(piece, x, z) < 1.7))
        wrong.add('covers a window')
    for (const [x, z] of features.doors) if (fromPiece(piece, x, z) < 2.5) wrong.add('too close to a glass door')
    for (const box of features.signs) {
      if (box.min.y > top + 0.3) continue
      const x = (box.min.x + box.max.x) / 2,
        z = (box.min.z + box.max.z) / 2
      if (fromPiece(piece, x, z) < 2) wrong.add('hides a sign')
    }
    for (const seat of seats) if (fromPiece(piece, seat.x, seat.z) < 1.8) wrong.add('crowds a seat')
    // Flush against a wall, or far enough off it to walk behind.
    let wall = Infinity
    for (const ring of houses) {
      if (Math.abs(ring[0][0] - piece.x) > 130 || Math.abs(ring[0][1] - piece.z) > 130) continue
      for (let i = 0; i < ring.length; i++)
        for (const [x, z] of points) wall = Math.min(wall, fromSegment(x, z, ring[i], ring[(i + 1) % ring.length]))
    }
    if (wall > 0.35 && wall < 1.1) wrong.add('leaves a slot too narrow to walk')
    return [...wrong]
  }
}

/** Whether walkers can still get round a piece on every side they could before. */
export function keepsWays(reach, pieces, piece) {
  const { n, ok, x0, z0 } = reach
  const span = Math.ceil((piece.length / 2 + 4) / 0.5),
    ci = Math.round((piece.x - x0) / 0.5),
    cj = Math.round((piece.z - z0) / 0.5)
  const near = pieces.filter((p) => Math.hypot(p.x - piece.x, p.z - piece.z) < 14)
  const open = (i, j, extra) => {
    if (i < 0 || j < 0 || i >= n || j >= n || !ok[j * n + i]) return false
    const x = x0 + i * 0.5,
      z = z0 + j * 0.5
    if (near.some((p) => fromSolids(p, x, z) <= 0.22)) return false
    return !(extra && fromSolids(piece, x, z) <= 0.22)
  }
  // Ground that was connected inside this window before must still be after.
  const flood = (extra) => {
    const part = new Map()
    let count = 0
    for (let j = cj - span; j <= cj + span; j++)
      for (let i = ci - span; i <= ci + span; i++) {
        if (part.has(j * n + i) || !open(i, j, extra)) continue
        const queue = [[i, j]]
        part.set(j * n + i, ++count)
        for (let q = 0; q < queue.length; q++) {
          const [a, b] = queue[q]
          for (const [u, v] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]])
            if (Math.abs(u - ci) <= span && Math.abs(v - cj) <= span && !part.has(v * n + u) && open(u, v, extra)) {
              part.set(v * n + u, count)
              queue.push([u, v])
            }
        }
      }
    return part
  }
  const before = flood(false),
    after = flood(true),
    joined = new Map()
  for (const [k, part] of after) {
    const old = before.get(k)
    if (!joined.has(old)) joined.set(old, part)
    else if (joined.get(old) !== part) return false
  }
  return true
}

/**
 * Every metre lattice point that a walking or cycling route between two
 * campus entrances passes, within the play areas. Cached, as it takes a while.
 */
export async function routeCells(world, areas) {
  const cache = world.root + '.cache/hide/routes.json'
  try {
    return JSON.parse(await readFile(cache, 'utf8'))
  } catch {
    /* Trace them once. */
  }
  const [{ expand, neighbors, network, offsets, waypoint, campus }, { travelCost }, { approaches }] = await Promise.all([
    world.load('wayfinding/grid.js'),
    world.load('wayfinding/search.js'),
    world.load('wayfinding/approaches.js'),
  ])
  const links = expand(new Uint8Array(await readFile(world.root + 'src/wayfinding/links.bin')))
  const goals = world.data.visits.flatMap((place) => approaches(place).map((g) => g.position))
  const used = new Set()
  const size = links.length,
    steps = offsets(campus)
  for (const bike of [false, true]) {
    const mask = neighbors(links, campus, bike),
      cost = travelCost(world.data.paths, campus, bike)
    const ends = goals.map((p) => network(links, p, bike, 3)[0]).filter((k) => k !== undefined)
    const dist = new Uint32Array(size),
      from = new Int32Array(size),
      done = new Uint8Array(size)
    for (let s = 0; s < ends.length - 1; s++) {
      dist.fill(0xffffffff)
      done.fill(0)
      // Buckets by distance: every edge costs under 2048.
      const buckets = Array.from({ length: 4096 }, () => [])
      let waiting = 1
      dist[ends[s]] = 0
      from[ends[s]] = -1
      buckets[0].push(ends[s])
      const targets = new Set(ends.slice(s + 1))
      for (let at = 0; waiting && targets.size; at++) {
        const bucket = buckets[at % 4096]
        for (let q = 0; q < bucket.length; q++) {
          const k = bucket[q]
          waiting--
          if (done[k] || dist[k] !== at) continue
          done[k] = 1
          targets.delete(k)
          const m = mask[k]
          for (let j = 0; j < 8; j++) {
            if (!(m & (1 << j))) continue
            const t = k + steps[j]
            if (done[t]) continue
            const d = at + (cost[k] + cost[t]) * (j % 2 ? 7 : 5) + (mask[t] === 255 ? 0 : bike ? 98 : 45)
            if (d >= dist[t]) continue
            dist[t] = d
            from[t] = k
            buckets[d % 4096].push(t)
            waiting++
          }
        }
        bucket.length = 0
      }
      for (const end of ends.slice(s + 1))
        if (dist[end] !== 0xffffffff)
          for (let k = end; k >= 0 && !used.has(k * 2 + bike); k = from[k]) used.add(k * 2 + bike)
    }
  }
  const cells = []
  for (const key of used) {
    const [x, z] = waypoint(key >> 1, campus)
    if (areas.some((a) => Math.hypot(x - a.x, z - a.z) < a.r + 5)) cells.push([x, z, key & 1])
  }
  await mkdir(world.root + '.cache/hide', { recursive: true })
  await writeFile(cache, JSON.stringify(cells))
  return cells
}

/** Whether a piece sits on a direction route. A rider is wider than a walker. */
export function routeJudge(cells) {
  const near = squares(cells, ([x, z]) => [[x, z]])
  return (piece) => {
    for (const [x, z, bike] of near(piece.x, piece.z, piece.length / 2 + 2))
      if (fromPiece(piece, x, z) < (bike ? 0.95 : 0.75)) return true
    return false
  }
}
