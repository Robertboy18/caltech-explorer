import { pondOutline } from './lilyEntry'
import { bounds, inside } from '../../gameplay/geo'
import lots from '../../../public/data/lots.json'

export const gardenTile = (x, z) => Math.floor(x / 65) + ',' + Math.floor(z / 65)

const cell = (x) => Math.floor(x / 6)

// A campus path can have hundreds of corners. Only edges crossing the
// sample's row can affect the even-odd test. Preserve the arithmetic and
// half-open endpoint rules of inside(), including at shared vertices.
export function plantingRing(points) {
  const [left, top, right, bottom] = bounds(points)
  const rows = new Map()
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j]
    if (b === d) continue
    for (let z = cell(Math.min(b, d)); z <= cell(Math.max(b, d)); z++) {
      if (!rows.has(z)) rows.set(z, [])
      rows.get(z).push(a, b, c - a, d, d - b)
    }
  }
  return (x, z) => {
    if (x < left || x > right || z < top || z > bottom) return false
    const row = rows.get(cell(z))
    if (!row) return false
    let odd = false
    for (let i = 0; i < row.length; i += 5) {
      const b = row[i + 1]
      if ((b > z) !== (row[i + 3] > z) &&
          x < row[i + 2] * (z - b) / row[i + 4] + row[i]) odd = !odd
    }
    return odd
  }
}

// Six-metre cells accelerate candidates. Each predicate retains the exact
// edge test so a boundary or a later site cannot shift the planting order.
function plantingGrid() {
  const cells = new Map()
  const key = (i, j) => i * 1024 + j
  function add([l, t, r, b], pad, hit) {
    for (let i = cell(l - pad); i <= cell(r + pad); i++)
      for (let j = cell(t - pad); j <= cell(b + pad); j++) {
        const k = key(i, j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(hit)
      }
  }
  function hits(x, z, r = 0.65) {
    return !!cells.get(key(cell(x), cell(z)))?.some((hit) => hit(x, z, r))
  }
  return { add, hits }
}

export function bedClearance(walks, visits) {
  const { add, hits } = plantingGrid()
  for (const [a, c, w, d] of walks)
    add(
      [a, c, a + w, c + d],
      0.45,
      (x, z) => x > a - 0.45 && x < a + w + 0.45 && z > c - 0.45 && z < c + d + 0.45,
    )
  for (const {
    walk: [a, b],
  } of visits)
    add([a, b, a, b], 1.3, (x, z) => Math.abs(a - x) < 1.3 && Math.abs(b - z) < 1.3)
  return hits
}

// The builder interleaves individual specimens and procedural groups.
// Include every newly appended tall tree before testing the next one.
export function canopySpacing(trees) {
  const { add, hits } = plantingGrid()
  let next = 0
  return (x, z) => {
    while (next < trees.length) {
      const [a, b, , height] = trees[next++]
      if (height > 5) add([a, b, a, b], 2.5, (u, v) => (u - a) ** 2 + (v - b) ** 2 < 6.25)
    }
    return hits(x, z)
  }
}

// Test the full painted width plus a verge for the trunk, even under
// tree shadows and road markings.
export function plantingMask(data) {
  const { add, hits } = plantingGrid()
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
    const contains = (p) => p.length > 12 ? plantingRing(p) : (x, z) => inside(p, x, z)
    const outer = contains(ring), inner = holes.map(contains)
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
        outer(x, z) &&
        !inner.some((hit) => hit(x, z)),
    )
    for (const p of [ring, ...holes])
      p.forEach((a, i) => edge(a, p[(i + 1) % p.length]))
  }
  for (const [line, w] of data.paths) {
    for (let i = 1; i < line.length; i++)
      edge(line[i - 1], line[i], w / 2 + 0.5)
    // Keep the original verge inside the dining court's new turn. This
    // leaves the concrete rim clear and preserves the seed in later beds.
    if (line.length > 3 && line[0][0] === 112.29 && line[1][0] === 135.6) {
      const bend = [136.14, 12.97]
      edge(line[0], bend, w / 2 + 0.5)
      edge(bend, line[3], w / 2 + 0.5)
    }
  }
  // The south edge of the paved Hall terrace stays put even where
  // the walking line bends north to avoid its columns. Keep shrubs
  // outside the full apron, including the return on the west side.
  edge([-95.69,100.11], [-89.38,102.1], 1.8)
  edge([-89.38,102.1], [-84.26,102.1], 1.8)
  edge([-84.26,102.1], [-65.08,101.8], 1.8)
  edge([-65.08,101.8], [-55.8,101.8], 1.8)
  for (const item of data.surfaces)
    if (
      ['Road', 'Path', 'Driveway', 'water', 'Athletic Field'].includes(item[0])
    )
      exclude(item[0] === 'water' ? [item[0], pondOutline(item[1]), ...item.slice(2)] : item)
  for (const lot of lots) exclude(lot)
  for (const { p, holes } of data.buildings) exclude(['building', p, ...holes])
  return hits
}
