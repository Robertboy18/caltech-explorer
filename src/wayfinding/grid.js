// Metre lattice within the playable part of the survey. The low nibble
// stores E, SE, S, SW edges for pedestrians. The upper nibble covers bikes.
// Every edge has been checked in both directions, so store it only once.
export const campus = { width: 991, height: 1137, x: -495, z: -575 }

export function tile(x, z, area = campus) {
  const i = Math.round(x - area.x),
    j = Math.round(z - area.z)
  return i >= 0 && i < area.width && j >= 0 && j < area.height ? i + area.width * j : -1
}

export function waypoint(index, area = campus) {
  return [area.x + (index % area.width), area.z + Math.floor(index / area.width)]
}

export function offsets({ width }) {
  return [1, width + 1, width, width - 1, -1, -width - 1, -width, 1 - width]
}

// Create a neighbour mask, including reverse edges, for the inner search loop.
export function neighbors(links, area, bike) {
  const steps = offsets(area)
  const mask = new Uint8Array(links.length)
  const shift = bike ? 4 : 0
  for (let i = 0; i < links.length; i++) {
    const m = (links[i] >> shift) & 15
    if (!m) continue
    mask[i] |= m
    for (let j = 0; j < 4; j++) if (m & (1 << j)) mask[i + steps[j]] |= 16 << j
  }
  return mask
}

export function network(links, [x, z], bike, radius = 2, area = campus) {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return []
  const steps = offsets(area)
  const out = []
  const bottom = Math.min(z + radius, area.z + area.height - 1)
  const right = Math.min(x + radius, area.x + area.width - 1)
  for (let b = Math.max(area.z, Math.ceil(z - radius)); b <= bottom; b++)
    for (let a = Math.max(area.x, Math.ceil(x - radius)); a <= right; a++) {
      const k = tile(a, b, area)
      if (k < 0 || (x - a) ** 2 + (z - b) ** 2 > radius ** 2) continue
      const shift = bike ? 4 : 0
      if (
        (links[k] >> shift) & 15 ||
        steps.some((d, j) => j < 4 && (links[k - d] >> shift) & (1 << j))
      )
        out.push(k)
    }
  const distance = (k) => {
    const [u, v] = waypoint(k, area)
    return (u - x) ** 2 + (v - z) ** 2
  }
  return out.sort((a, b) => distance(a) - distance(b))
}

export function expand(bytes, count = campus.width * campus.height) {
  const grid = new Uint8Array(count)
  let i = 0,
    n = 0
  while (i < bytes.length) {
    const tag = bytes[i++]
    const run = tag >= 128
    const length = run ? tag - 125 : tag + 1
    if (n + length > count || i + (run ? 1 : length) > bytes.length)
      throw Error('Invalid path data')
    if (run) grid.fill(bytes[i++], n, n + length)
    else {
      grid.set(bytes.subarray(i, i + length), n)
      i += length
    }
    n += length
  }
  if (n !== count) throw Error('Incomplete path data')
  return grid
}
