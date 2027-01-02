// `[u32 length][JSON header][positions][normals][albedo][emissive][kind]`,
// little endian, with the header padded so the floats start on a four-byte boundary.
export function packSoup({ count, positions, normals, albedo, emissive, kind }, meta) {
  const text = JSON.stringify({ ...meta, count })
  const header = new TextEncoder().encode(text.padEnd(Math.ceil(text.length / 4) * 4, ' '))
  const blocks = [positions, normals, albedo, emissive, kind]
  const bytes = new Uint8Array(4 + header.length + blocks.reduce((sum, b) => sum + b.byteLength, 0))
  new DataView(bytes.buffer).setUint32(0, header.length, true)
  bytes.set(header, 4)
  let at = 4 + header.length
  for (const block of blocks) {
    bytes.set(new Uint8Array(block.buffer, block.byteOffset, block.byteLength), at)
    at += block.byteLength
  }
  return bytes
}
