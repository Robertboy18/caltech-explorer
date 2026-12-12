import { bounds, inside } from './geo'
import lots from '../public/data/lots.json'

// Spatial buckets in campus metres. Test the full painted width, plus a
// verge for the trunk. This works even under tree shadows and road markings.
export function plantingMask(data) {
  const cells = new Map()
  const cell = (x) => Math.floor(x / 12)
  const key = (i, j) => i * 1024 + j
  function add([l, t, r, b], pad, hit) {
    for (let i = cell(l - pad); i <= cell(r + pad); i++)
      for (let j = cell(t - pad); j <= cell(b + pad); j++) {
        const k = key(i, j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(hit)
      }
  }
  function edge([x, z], [X, Z], width = 0) {
    const dx = X - x,
      dz = Z - z,
      len = dx * dx + dz * dz || 1
    add(
      [Math.min(x, X), Math.min(z, Z), Math.max(x, X), Math.max(z, Z)],
      width + 1.5,
      (u, v, r) => {
        const t = Math.min(1, Math.max(0, ((u - x) * dx + (v - z) * dz) / len))
        return (u - x - t * dx) ** 2 + (v - z - t * dz) ** 2 < (width + r) ** 2
      },
    )
  }
  function exclude([kind, ring, ...holes]) {
    // The field polygon runs past the backstop onto the lawn by the pool.
    add(
      bounds(ring),
      0,
      (x, z) =>
        !(
          kind === 'Athletic Field' &&
          x > -170 &&
          x < -130 &&
          z > 397 &&
          z < 409
        ) &&
        inside(ring, x, z) &&
        !holes.some((h) => inside(h, x, z)),
    )
    for (const p of [ring, ...holes])
      p.forEach((a, i) => edge(a, p[(i + 1) % p.length]))
  }
  for (const [line, w] of data.paths)
    for (let i = 1; i < line.length; i++)
      edge(line[i - 1], line[i], w / 2 + 0.5)
  for (const item of data.surfaces)
    if (
      ['Road', 'Path', 'Driveway', 'water', 'Athletic Field'].includes(item[0])
    )
      exclude(item)
  for (const lot of lots) exclude(lot)
  for (const { p, holes } of data.buildings) exclude(['building', p, ...holes])
  return (x, z, r = 0.65) =>
    !!cells.get(key(cell(x), cell(z)))?.some((hit) => hit(x, z, r))
}
