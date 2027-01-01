import { afterEach, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { loadHeights, packHeights, unpackHeights } from '../src/engine/heights'
import { host, installed, paths, release, storage } from './offlineHarness.js'

const raw = readFileSync('public/data/relief.bin')
const heights = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2)
const current = packHeights(heights)
const compressed = gzipSync(current, { level: 9 })

// A host can change builds between a document request and its survey request.
function originalPack(src) {
  const out = new Uint8Array(src.length * 2)
  for (let i = 0; i < src.length; i++) {
    const diff = src[i] - (i ? src[i - 1] : 0)
    out[i] = diff
    out[i + src.length] = diff >> 8
  }
  return out
}

test('save at least a quarter of the packed survey with no change to a centimetre', () => {
  const old = gzipSync(originalPack(heights), { level: 9 })
  expect(compressed.length).toBeLessThan(old.length * 0.75)
  expect(Buffer.from(unpackHeights(current).buffer).equals(raw)).toBe(true)
})

test('the new payload cannot match the byte count checked by legacy clients', () => {
  expect(current.length).not.toBe(raw.length)
})

test('signed extremes round trip across rows, corners and the sign bit', () => {
  const values = Int16Array.from({ length: 1001 * 4 + 1 }, (_, i) =>
    [-32768, 32767, 0, -1, 16384, -16384, 1][(i * 3 + Math.floor(i / 1001)) % 7])
  expect(unpackHeights(packHeights(values))).toEqual(values)
  expect(unpackHeights(originalPack(values))).toEqual(values)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function serve(bytes) {
  vi.stubEnv('PROD', true)
  const asked = []
  vi.stubGlobal('fetch', async (url) => {
    asked.push(url)
    return new Response(url.includes('.packed') ? bytes : raw)
  })
  return asked
}

test.each([
  ['the original build', gzipSync(originalPack(heights))],
  ['the current build', compressed],
])('the browser reads the packed survey from %s without a duplicate transfer', async (_, body) => {
  const requests = serve(body)
  expect(Buffer.from((await loadHeights('?v=route')).buffer).equals(raw)).toBe(true)
  expect(requests).toEqual(['./data/heights.packed?v=route'])
})

test.each([
  ['an unknown format', current.slice().fill(241, 0, 1)],
  ['an unsupported version', current.slice().fill(3, 4, 5)],
  ['an interrupted packing job with the legacy byte count', current.subarray(0, raw.length)],
])('%s falls back to the checked raw survey online and offline', async (_, bad) => {
  const bytes = gzipSync(bad)
  const requests = serve(bytes)
  expect(Buffer.from((await loadHeights('?v=route')).buffer).equals(raw)).toBe(true)
  expect(requests).toEqual(['./data/heights.packed?v=route', './data/relief.bin?v=route'])
  vi.unstubAllGlobals()
  const edition = release('c', { 'data/heights.packed': bytes })
  const site = host(edition)
  const caches = storage(site)
  await installed(edition, site, caches)
  expect(paths(caches, edition)).toContain('data/relief.bin')
  expect(paths(caches, edition)).not.toContain('data/heights.packed')
})

test('updating an offline edition preserves both surveys under their own release', async () => {
  const a = release('a', { 'data/heights.packed': gzipSync(originalPack(heights)) })
  const b = release('b', { 'data/heights.packed': compressed })
  const site = host(a)
  const caches = storage(site)
  await installed(a, site, caches)
  site.publish(b)
  const sw = await installed(b, site, caches)
  for (const edition of [a, b]) {
    expect(paths(caches, edition)).toContain('data/heights.packed')
    expect(paths(caches, edition)).not.toContain('data/relief.bin')
    const response = await sw.get('data/heights.packed?v=' + edition.revision)
    expect(Buffer.from(await response.arrayBuffer()).equals(edition.content['data/heights.packed'])).toBe(true)
  }
})
