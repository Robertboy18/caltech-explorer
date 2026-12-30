// Where people can get to in a play area, the places a seeker looks from, and
// how much of that ground cannot see a given hider. Plain arithmetic: the
// world only says what is blocked.
export const pace = 0.5 // lattice walked to find what connects
const look = 2 // metres between viewpoints
const rise = 0.05 // height kept for each viewpoint, metres
export const viewRange = [6, 30]

/** The largest connected walkable part of an area's circle, on a half metre lattice. */
export function reachable(world, area) {
  const x0 = area.x - area.r,
    z0 = area.z - area.r,
    n = Math.round((2 * area.r) / pace) + 1
  const open = new Uint8Array(n * n),
    height = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pace,
        z = z0 + j * pace
      if (Math.hypot(x - area.x, z - area.z) > area.r || world.blocked(x, z)) continue
      open[j * n + i] = 1
      height[j * n + i] = world.ground(x, z)
    }
  const steps = (k, t) => open[t] && Math.abs(height[t] - height[k]) <= 0.3
  const part = new Int32Array(n * n),
    queue = new Int32Array(n * n)
  let count = 0,
    best = 0,
    most = 0
  for (let s = 0; s < n * n; s++) {
    if (!open[s] || part[s]) continue
    count++
    part[s] = count
    queue[0] = s
    let end = 1
    for (let q = 0; q < end; q++) {
      const k = queue[q],
        i = k % n
      for (const t of [i && k - 1, i < n - 1 && k + 1, k - n, k + n])
        if (t !== false && t >= 0 && t < n * n && !part[t] && steps(k, t)) {
          part[t] = count
          queue[end++] = t
        }
    }
    if (end > most) [best, most] = [count, end]
  }
  const ok = Uint8Array.from(part, (p) => +(p === best && p > 0))
  const at = (x, z) => {
    const i = Math.round((x - x0) / pace),
      j = Math.round((z - z0) / pace)
    return i >= 0 && j >= 0 && i < n && j < n ? j * n + i : -1
  }
  const points = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      if (ok[j * n + i]) points.push({ x: x0 + i * pace, z: z0 + j * pace, y: height[j * n + i] })
  return { x0, z0, n, ok, height, points, has: (x, z) => ok[at(x, z)] === 1, at }
}

/** The viewpoints of an area, packed: a height for each lattice point anyone can stand on. */
export function packViews(area, reach, y0) {
  const n = Math.floor((2 * area.r) / look) + 1,
    bytes = new Uint8Array(n * n).fill(255)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = area.x - area.r + i * look,
        z = area.z - area.r + j * look,
        k = reach.at(x, z)
      if (k >= 0 && reach.ok[k]) bytes[j * n + i] = Math.max(0, Math.min(254, Math.round((reach.height[k] - y0) / rise)))
    }
  return Buffer.from(bytes).toString('base64')
}

/** Feet positions a seeker may look from, out of one area of rooms/hideSight.json. */
export function readViews(area, { views, y0 }) {
  const bytes = Uint8Array.from(atob(views), (c) => c.charCodeAt(0)),
    n = Math.floor((2 * area.r) / look) + 1,
    out = []
  for (let k = 0; k < bytes.length; k++)
    if (bytes[k] !== 255)
      out.push({ x: area.x - area.r + (k % n) * look, z: area.z - area.r + Math.floor(k / n) * look, y: y0 + bytes[k] * rise })
  return out
}

/**
 * The share of viewpoints 6 to 30 m away from which a standing seeker is not
 * sent the hider.
 */
export function hiddenShare(sees, areaId, views, hider) {
  let hidden = 0,
    total = 0
  for (const view of views) {
    const d = Math.hypot(view.x - hider.x, view.z - hider.z)
    if (d < viewRange[0] || d > viewRange[1]) continue
    total++
    if (!sees(areaId, view, hider)) hidden++
  }
  return total ? hidden / total : 0
}
