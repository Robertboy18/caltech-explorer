import { test, expect, vi, afterEach } from 'vitest'
import { LinearFilter, RedFormat, RGFormat } from 'three'
import { edgeDistances, plantingCoverage, roadPixels } from '../src/materials/surfacePixels'
import { surfaceBake } from '../src/materials/surfaceBake'
import { finishPixels, mapSize, layers } from '../src/materials/finishPixels'

vi.mock('../src/materials/surfacePixels', async original => ({
  ...await original(), roadPixels: vi.fn(() => new Uint8Array([18,90])),
  roadCoverage: vi.fn(() => new Uint8ClampedArray([0,0,0,255])),
}))

const w = 23
const pixels = Uint8ClampedArray.from({ length: w*w*4 }, (_, i) => (i*79 + 13) % 251)
const ctx = { canvas: {width:w}, getImageData: () => ({data:pixels.slice()}) }
afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

test.each(['unsupported','start failure','early failure'])('%s before either raster uses the same local fallback', async mode => {
  vi.stubGlobal('document', {createElement: () => ({})})
  if (mode === 'start failure') {
    vi.stubGlobal('Worker', class {
      constructor() { queueMicrotask(() => this.onerror({ preventDefault() {} })) }
      terminate() {}
    })
  }
  const worker = mode === 'early failure' ? {
    terminate() {},
    postMessage() { this.onerror({preventDefault(){}}) },
  } : undefined
  const fields = surfaceBake({paths:[], surfaces:[]}, worker)
  await fields.start()
  const plants = fields.planting(ctx)
  await fields.finish()
  expect(roadPixels).toHaveBeenCalledTimes(1)
  expect([...fields.roads.image.data]).toEqual([18,90])
  expect(plants.image.data).toEqual(edgeDistances(plantingCoverage(ctx),w,true,1))
})

test('single channel planting has the same fractional edge distances as RGBA', () => {
  const full = pixels.slice()
  for (let i=0;i<full.length;i+=4)
    full[i+3] = Math.round(255*Math.max(0,Math.min(1,(full[i+1]-full[i]+16)/40)))
  expect(edgeDistances(plantingCoverage(ctx),w,true,1)).toEqual(edgeDistances(full,w,true))
})

test.each(['ok', 'error', 'timeout', 'messageerror', 'post'])('worker %s settles both terrain textures and releases the worker', async mode => {
  vi.stubGlobal('document', {createElement: () => ({})})
  vi.useFakeTimers()
  const roads = new Uint8Array([15,33])
  const worker = {
    terminate: vi.fn(),
    postMessage(message) {
      if (message.kind === 'roads') this.onmessage({data: {kind:'roads',pixels:roads}})
      else if (message.kind === 'finishes') this.onmessage({data: {kind:'finishes',pixels:new Uint8Array(mapSize*mapSize*2*layers.length)}})
      else if (message.kind === 'grain') this.onmessage({data: {kind:'grain',pixels:new Uint8Array(512*512*4)}})
      else if (mode === 'post') throw Error('not cloneable')
      else if (mode === 'error') this.onerror({preventDefault() {}})
      else if (mode === 'messageerror') this.onmessageerror()
      else if (mode === 'ok') this.onmessage({data:{kind:'planting',pixels:
        edgeDistances(message.coverage,message.width,true,1)}})
    },
  }
  const fields = surfaceBake({paths:[],surfaces:[]}, worker)
  const plants = fields.planting(ctx)
  const done = fields.finish()
  if (mode === 'timeout') vi.advanceTimersByTime(3000)
  await done
  expect(fields.roads.image.data).toBe(roads)
  expect(fields.roads.format).toBe(RGFormat)
  expect(plants.format).toBe(RedFormat)
  expect(plants.flipY).toBe(true)
  expect(plants.minFilter).toBe(LinearFilter)
  expect(plants.image.data).toEqual(edgeDistances(plantingCoverage(ctx),w,true,1))
  expect(worker.terminate).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
})

test.each(['ok', 'timeout', 'error'])(
  'grain and paired maps are ready before the first draw after worker %s',
  async (status) => {
    vi.useFakeTimers()
    vi.resetModules()
    const { surfaceBake } = await import('../src/materials/surfaceBake')
    const { grain } = await import('../src/materials/grain')
    const { grainPixels } = await import('../src/materials/grainPixels')
    const { finishMaps, uvFinish } = await import('../src/materials/finishMaps')
    vi.stubGlobal('document', { createElement: () => ({}) })
    const worker = {
      terminate: vi.fn(),
      postMessage({ kind }) {
        if (kind === 'roads') this.onmessage({ data: { kind, pixels: new Uint8Array([18, 90]) } })
      },
    }
    const surfaces = surfaceBake({ paths: [], surfaces: [] }, worker)
    const material = grain()
    const atlas = finishMaps()
    const leaf = uvFinish('leaf', .001)
    expect(leaf.bumpMap.image.data).toBeNull()
    expect(material.image.data).toBeNull()
    const ready = surfaces.finish()
    const pixels = grainPixels()
    const finishes = finishPixels()
    if (status === 'ok') {
      worker.onmessage({ data: { kind: 'finishes', pixels: finishes } })
      worker.onmessage({ data: { kind: 'grain', pixels } })
    }
    else if (status === 'error') worker.onerror({ preventDefault() {} })
    else vi.advanceTimersByTime(3000)
    await ready
    expect(grain()).toBe(material)
    if (status === 'ok') expect(material.image.data).toBe(pixels)
    expect(Buffer.from(material.image.data).equals(Buffer.from(pixels))).toBe(true)
    expect(material.version).toBeGreaterThan(0)
    expect(Buffer.from(atlas.image.data).equals(Buffer.from(finishes))).toBe(true)
    const index = layers.indexOf('leaf') * mapSize * mapSize
    expect(leaf.bumpMap.image.data[100]).toBe(finishes[2*(index+100)])
    expect(leaf.specularMap.image.data[100]).toBe(finishes[2*(index+100)+1])
    expect(worker.terminate).toHaveBeenCalledOnce()
  },
)
