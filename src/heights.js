// An east-west difference fits in one byte on most of campus. Keep both
// bytes in separate planes so gzip compresses the high bytes cheaply.
export function packHeights(samples) {
  const n = samples.length,
    bytes = new Uint8Array(2 * n)
  for (let i = 0; i < n; i++) {
    const diff = samples[i] - (i ? samples[i - 1] : 0)
    bytes[i] = diff
    bytes[i + n] = diff >> 8
  }
  return bytes
}
export function unpackHeights(bytes) {
  const n = bytes.length / 2,
    out = new Int16Array(n)
  let y = 0
  for (let i = 0; i < n; i++) {
    y = (y + (bytes[i] | (bytes[i + n] << 8))) & 65535
    out[i] = y
  }
  return out
}
// The terrain grids are decimal text in JSON. Keep each height as the change
// in centimetres from the one before, zigzagged into three byte planes, after a
// small header that names the grids.
const grids = ['near', 'far']
const exactKeys = (value, keys) => Object.keys(value).sort().join() === [...keys].sort().join()
export function packTerrain(terrain) {
  if (!exactKeys(terrain, grids)) throw Error('Unknown terrain grid')
  const planes = grids.map((key) => {
    const grid = terrain[key],
      n = (2 * grid.n + 1) ** 2
    if (!exactKeys(grid, ['step', 'n', 'h']) || grid.h.length !== n)
      throw Error('Unknown terrain layout')
    const bytes = new Uint8Array(3 * n)
    let before = 0
    for (let i = 0; i < n; i++) {
      const height = grid.h[i],
        cm = Math.round(height * 100)
      if (!(Math.abs(cm) < 4e6) || !Object.is(cm / 100, height))
        throw Error('Terrain height cannot be packed exactly: ' + height)
      const diff = cm - before,
        zigzag = (diff << 1) ^ (diff >> 31)
      before = cm
      bytes[i] = zigzag
      bytes[i + n] = zigzag >> 8
      bytes[i + 2 * n] = zigzag >> 16
    }
    return bytes
  })
  const header = new TextEncoder().encode(
    JSON.stringify(
      Object.fromEntries(grids.map((k) => [k, { step: terrain[k].step, n: terrain[k].n }])),
    ),
  )
  const out = new Uint8Array(4 + header.length + planes.reduce((sum, p) => sum + p.length, 0))
  new DataView(out.buffer).setUint32(0, header.length, true)
  let at = 4
  for (const part of [header, ...planes]) {
    out.set(part, at)
    at += part.length
  }
  return out
}
export function unpackTerrain(bytes) {
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)))
  let at = 4 + length
  const terrain = {}
  for (const key of grids) {
    const { step, n: half } = header[key],
      n = (2 * half + 1) ** 2
    if (!(at + 3 * n <= bytes.length)) throw Error('Incomplete terrain')
    const h = new Array(n)
    let cm = 0
    for (let i = 0; i < n; i++) {
      const zigzag = bytes[at + i] | (bytes[at + n + i] << 8) | (bytes[at + 2 * n + i] << 16)
      cm += (zigzag >>> 1) ^ -(zigzag & 1)
      h[i] = cm / 100
    }
    terrain[key] = { step, n: half, h }
    at += 3 * n
  }
  if (at !== bytes.length) throw Error('Incomplete terrain')
  return terrain
}
const inflate = (response) =>
  new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
export async function loadTerrain(version = '') {
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
    try {
      const response = await fetch('./data/terrain.packed' + version)
      // The offline copy answers 204 when it saved the original instead.
      if (response.status === 200)
        return unpackTerrain(new Uint8Array(await inflate(response)))
    } catch {
      /* The original survey is still published. */
    }
  }
  const response = await fetch('./data/terrain.json' + version)
  if (!response.ok) throw Error('Incomplete terrain data')
  return response.json()
}
export async function loadHeights(version = '') {
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
    try {
      const res = await fetch('./data/heights.packed' + version)
      if (res.ok) {
        const buf = await inflate(res)
        if (buf.byteLength === 1001 * 1201 * 2)
          return unpackHeights(new Uint8Array(buf))
      }
    } catch {
      /* Older browsers can read the original survey. */
    }
  }
  const response = await fetch('./data/relief.bin' + version)
  const buffer = await response.arrayBuffer()
  if (!response.ok || buffer.byteLength !== 1001 * 1201 * 2)
    throw Error('Incomplete terrain survey')
  return new Int16Array(buffer)
}
