import { DataTexture, LinearFilter, RedFormat, RGFormat } from 'three'
import { finishMaps } from './finishMaps'
import { grain } from './grain'
import { edgeDistances, roadPixels, plantingCoverage, roadCoverage } from './surfacePixels'

// Queue the street field while buildings are assembled. Protect older
// browsers and offline installs with the exact same synchronous rasterizer.
function startSurfaceWorker() {
  try {
    return new Worker(new URL('./surfaceWorker.js', import.meta.url), { type: 'module' })
  } catch { /* synchronous fallback */ }
}

export function surfaceBake({ paths, surfaces }, worker = startSurfaceWorker()) {
  const pending = new Map()
  const finished = []
  let begin
  const ready = new Promise(resolve => { begin = resolve })
  function stop() {
    begin()
    worker?.terminate()
    worker = undefined
    for (const resolve of pending.values()) resolve()
    pending.clear()
  }
  if (worker) {
    worker.onmessage = ({ data }) => {
      begin()
      pending.get(data.kind)?.(data.pixels)
      pending.delete(data.kind)
    }
    worker.onerror = event => {
      event.preventDefault()
      stop()
    }
    worker.onmessageerror = stop
  }

  function bake(message, w, h, fallback) {
    const planting = message.kind === 'planting'
    const map = new DataTexture(null, w, h, planting ? RedFormat : RGFormat)
    map.flipY = planting
    map.minFilter = map.magFilter = LinearFilter
    schedule(message, map, fallback)
    return map
  }

  function schedule(message, map, fallback, ready) {
    function apply(pixels) {
      map.image.data = pixels ?? fallback()
      map.needsUpdate = true
      ready?.()
    }
    if (worker) {
      // Retain the single-channel coverage until the worker succeeds so
      // recovery does not depend on a canvas already painted with shadows.
      finished.push(new Promise(resolve => {
        pending.set(message.kind, resolve)
        try { worker.postMessage(message, message.mask ? [message.mask.buffer] : []) } catch { stop() }
      }).then(apply))
    } else apply()
  }

  // Keep both canvas reads on the main thread. OffscreenCanvas readback
  // serialized behind construction on Chrome. A transferable lets the
  // worker start the numerical pass immediately, without a second copy.
  function draw() {
    const canvas = document.createElement('canvas')
    const mask = roadCoverage({ paths, surfaces }, canvas)
    canvas.width = canvas.height = 1
    return mask
  }
  const mask = draw()
  const roads = bake({ kind: 'roads', mask, surfaces }, 3000, 3400, () =>
    roadPixels(mask.byteLength ? mask : draw(), surfaces))
  if (worker) finishMaps((map, fallback, ready) => schedule({ kind: 'finishes' }, map, fallback, ready))
  if (worker) grain((map, fallback) => schedule({ kind: 'grain' }, map, fallback))
  return {
    // Give the worker one chance to take ownership of the mask. Once a
    // long build starts, some browsers delay outstanding worker messages.
    async start() {
      if (!worker) return
      const timer = setTimeout(begin, 100)
      await ready
      clearTimeout(timer)
    },
    roads,
    planting(ctx) {
      const width = ctx.canvas.width
      const coverage = plantingCoverage(ctx)
      return bake({ kind: 'planting', width, coverage }, width, width, () =>
        edgeDistances(coverage, width, true, 1))
    },
    async finish() {
      const timer = setTimeout(stop, 3000)
      try { await Promise.all(finished) }
      finally {
        clearTimeout(timer)
        stop()
      }
    },
  }
}
