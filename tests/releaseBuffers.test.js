// Low and Performance draw neither sun shadows nor the post pass, so the
// buffers for them are given back when quality drops.
import { expect, test } from 'vitest'
import * as T from 'three'
import { photographicLight, releaseHighBuffers } from '../src/light'

test('dropping to a lightweight level frees the sun map and the scene target', () => {
  const targets = []
  const renderer = {
    capabilities: { maxSamples: 4 },
    getDrawingBufferSize: (size) => size.set(320, 200),
    setRenderTarget: (target) => target && targets.push(target),
    render() {},
  }
  const expose = photographicLight(renderer),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(),
    sun = new T.DirectionalLight()
  expose(scene, cam, false)
  const [target] = targets
  const map = (sun.shadow.map = new T.WebGLRenderTarget(2048, 2048))
  const freed = []
  for (const buffer of [map, target]) buffer.addEventListener('dispose', () => freed.push(buffer))

  releaseHighBuffers(expose, sun)
  expect(freed).toEqual([map, target])
  // Three builds a new map only when the old one is gone.
  expect(sun.shadow.map).toBeNull()

  // Returning to High draws into the same target object again.
  expose(scene, cam, false)
  expect(targets.at(-1)).toBe(target)
  expect(() => releaseHighBuffers(expose, sun)).not.toThrow()
})

// Called again as the context is lost, while deletes are still ignored. A
// buffer left for later would be deleted in the context that replaced it.
test('the smoothing target of a High launch is given back too', () => {
  const targets = []
  const renderer = {
    capabilities: { maxSamples: 4 },
    getContext: () => ({ getContextAttributes: () => ({ antialias: false }) }),
    getDrawingBufferSize: (size) => size.set(320, 200),
    setRenderTarget: (target) => target && targets.push(target),
    render() {},
  }
  const expose = photographicLight(renderer, true)
  expose(new T.Scene(), new T.PerspectiveCamera(), true)
  const freed = []
  targets[0].addEventListener('dispose', () => freed.push(targets[0]))

  releaseHighBuffers(expose, new T.DirectionalLight())
  expect(freed).toEqual([targets[0]])
  // Nothing is left to delete the next time.
  releaseHighBuffers(expose, new T.DirectionalLight())
  expect(freed).toHaveLength(1)
})
