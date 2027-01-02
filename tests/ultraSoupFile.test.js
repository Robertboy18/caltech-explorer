import { expect, test } from 'vitest'
import { packSoup } from '../src/engine/ultra/soupFile'

test('a packed room reads back as its header and five float blocks', () => {
  const block = (seed) => new Float32Array([seed, seed + 1, seed + 2])
  const soup = { count: 1, positions: block(1), normals: block(4), albedo: block(7), emissive: block(10), kind: new Float32Array([2]) }

  const bytes = packSoup(soup, { room: '043', sun: [0, 1, 0] })

  const length = new DataView(bytes.buffer).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)))
  expect(header).toEqual({ room: '043', sun: [0, 1, 0], count: 1 })
  expect((4 + length) % 4).toBe(0)
  expect(Array.from(new Float32Array(bytes.buffer, 4 + length))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 2])
})
