// The baked light grid written by tools/bake/bake_probes.py: gzip of
// `[u32 length][JSON header][RGBA bytes]`, with six faces stacked in depth.
export async function readProbes(buffer) {
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  const plain = await new Response(stream).arrayBuffer()
  const length = new DataView(plain).getUint32(0, true)
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(plain, 4, length)))
  const data = new Uint8Array(plain, 4 + length)
  const [x, y, z] = info.dims
  if (data.length !== x * y * z * 6 * 4) throw Error('The light grid does not match its size')
  return { ...info, data }
}
