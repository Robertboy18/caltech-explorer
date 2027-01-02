import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { offsets, campus, expand, tile } from '../src/wayfinding/grid'
import { trimPatch } from '../rooms/buddyPaths'
import { walkPatches } from '../rooms/playfield'

const linksFile = readFileSync('src/wayfinding/links.bin')
const steps = offsets(campus)

test('only companion walks lose the edges through a blocked corner or endpoint', () => {
  const original = expand(linksFile),
    links = original.slice()
  walkPatches((x, z, walk) => trimPatch(links, x, z, walk))
  expect(original[tile(308, 94)] & 2).toBe(2)
  expect(links[tile(308, 94)] & 2).toBe(0)
  const post = tile(88, -139)
  expect(links[post] & 15).toBe(0)
  for (let i = 0; i < 4; i++) expect(links[post - steps[i]] & (1 << i)).toBe(0)
  expect(links.some((byte, k) => (byte ^ original[k]) & 240)).toBe(false)
  expect(links.some((byte, k) => byte & ~original[k])).toBe(false)
})

test('every fine cell on a lattice edge trims the right direction even at negative coordinates', () => {
  const left = -24,
    top = -40
  const links = new Uint8Array(campus.width * campus.height).fill(255)
  for (const [x, z] of [
    [left, top],
    [left + 7, top + 7],
  ]) {
    const k = tile(x, z)
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const walk = new Uint8Array(512)
        walk[((z - top) * 8 + r) * 8 + x - left] = 1 << c
        trimPatch(links, left, top, walk)
        expect(!!(links[k] & 1)).toBe(r !== 0)
        expect(!!(links[k] & 2)).toBe(c !== r)
        expect(!!(links[k] & 4)).toBe(c !== 0)
        expect(!!(links[k + 1] & 8)).toBe(c + r !== 7 && c + r !== 8)
        if (!r && !c) {
          expect(links[k] & 15).toBe(0)
          for (let j = 0; j < 4; j++) expect(links[k - steps[j]] & (1 << j)).toBe(0)
        }
        links[k] = links[k + 1] = 255
        for (let j = 0; j < 4; j++) links[k - steps[j]] = 255
      }
  }
})
