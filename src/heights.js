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
export async function loadHeights(version = '') {
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
    try {
      const res = await fetch('./data/heights.packed' + version)
      if (res.ok) {
        const buf = await new Response(
          res.body.pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer()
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
