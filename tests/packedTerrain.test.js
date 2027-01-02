import { afterEach, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { loadTerrain, packTerrain, unpackTerrain } from '../src/engine/heights.js'

const json = readFileSync('public/data/terrain.json', 'utf8')
const survey = JSON.parse(json)
const small = {
  near: { step: 10, n: 1, h: [252.11, -228.07, 2754.73, 0, 0.01, -0.01, 230.5, 230.49, 1] },
  far: { step: 150, n: 1, h: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
}

test('the packed terrain restores every surveyed height exactly and is smaller on the wire', () => {
  const packed = packTerrain(survey)
  const restored = unpackTerrain(packed)
  expect(restored).toEqual(survey)
  for (const key of ['near', 'far'])
    expect(restored[key].h.every((v, i) => Object.is(v, survey[key].h[i]))).toBe(true)
  const before = gzipSync(json, { level: 9 }).length
  const after = gzipSync(packed, { level: 9 }).length
  expect(before - after).toBeGreaterThan(120000)
  expect(unpackTerrain(packTerrain(small))).toEqual(small)
})

test('packing refuses data it cannot reproduce', () => {
  const change = (edit) => {
    const copy = structuredClone(small)
    edit(copy)
    return () => packTerrain(copy)
  }
  expect(change((t) => (t.near.h[3] = 1.005))).toThrow()
  expect(change((t) => (t.near.h[3] = NaN))).toThrow()
  expect(change((t) => (t.near.h[3] = 90000))).toThrow()
  expect(change((t) => t.far.h.pop())).toThrow()
  expect(change((t) => (t.near.extra = 1))).toThrow()
  expect(change((t) => (t.water = []))).toThrow()
})

test('a truncated or padded download is rejected instead of bending the ground', () => {
  const packed = packTerrain(small)
  expect(() => unpackTerrain(packed.slice(0, -1))).toThrow()
  expect(() => unpackTerrain(new Uint8Array([...packed, 0]))).toThrow()
  expect(() => unpackTerrain(new Uint8Array(0))).toThrow()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function serve(packed, plain = () => new Response(JSON.stringify(small))) {
  vi.stubEnv('PROD', true)
  const asked = []
  vi.stubGlobal('fetch', async (url) => {
    asked.push(url)
    return url.includes('.packed') ? packed() : plain()
  })
  return asked
}
const good = () => new Response(gzipSync(packTerrain(small)))

test('a release loads only the packed terrain', async () => {
  const asked = serve(good)
  expect(await loadTerrain('?v=abc')).toEqual(small)
  expect(asked).toEqual(['./data/terrain.packed?v=abc'])
})

test.each([
  ['the edition saved the original', () => new Response(null, { status: 204 })],
  ['the host lacks the file', () => new Response('missing', { status: 404 })],
  ['the request fails', () => Promise.reject(TypeError('offline'))],
  ['the bytes are corrupted', () => new Response(gzipSync(packTerrain(small)).fill(7, 12, 16))],
  ['the file is cut short', () => new Response(gzipSync(packTerrain(small).slice(0, -4)))],
])('the original survey is read when %s', async (_, packed) => {
  const asked = serve(packed)
  expect(await loadTerrain('?v=abc')).toEqual(small)
  expect(asked).toEqual(['./data/terrain.packed?v=abc', './data/terrain.json?v=abc'])
})

test('a browser without DecompressionStream and the dev server never ask for the packed file', async () => {
  let asked = serve(good)
  vi.stubGlobal('DecompressionStream', undefined)
  expect(await loadTerrain('?v=abc')).toEqual(small)
  expect(asked).toEqual(['./data/terrain.json?v=abc'])
  vi.unstubAllGlobals()
  asked = serve(good)
  vi.stubEnv('PROD', false)
  expect(await loadTerrain('?v=campus61')).toEqual(small)
  expect(asked).toEqual(['./data/terrain.json?v=campus61'])
})

test('a failing server is reported, not read as terrain', async () => {
  serve(
    () => new Response(null, { status: 503 }),
    () => new Response('{}', { status: 503 }),
  )
  await expect(loadTerrain('?v=abc')).rejects.toThrow()
})
