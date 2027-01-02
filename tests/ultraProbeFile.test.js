import { gzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { readProbes } from '../src/engine/ultra/probeFile'

// The layout bake_probes.py writes: gzip of [u32 length][JSON header][bytes].
function baked(info, body) {
  const text = JSON.stringify(info)
  const header = new TextEncoder().encode(text.padEnd(Math.ceil(text.length / 4) * 4, ' '))
  const plain = new Uint8Array(4 + header.length + body.length)
  new DataView(plain.buffer).setUint32(0, header.length, true)
  plain.set(header, 4)
  plain.set(body, 4 + header.length)
  return new Uint8Array(gzipSync(plain)).buffer
}

const info = { room: '043', min: [-1, 0, -2], step: 0.5, dims: [2, 1, 2], scale: 2.5, lampTint: [1.1, 1, 0.8] }

test('reads a baked light grid with six faces along its depth', async () => {
  const body = new Uint8Array(2 * 1 * 2 * 6 * 4).map((_, i) => i)

  const probes = await readProbes(baked(info, body))

  expect(probes).toMatchObject(info)
  expect(Array.from(probes.data)).toEqual(Array.from(body))
})

test('refuses a file whose size does not match its grid', async () => {
  await expect(readProbes(baked(info, new Uint8Array(10)))).rejects.toThrow('light grid')
})
