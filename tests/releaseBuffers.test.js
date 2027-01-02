// Low and Performance draw neither sun shadows nor the post pass, so the
// buffers for them are given back when quality drops.
import { expect, test } from 'vitest'
import * as T from 'three'
import { photographicLight, releaseHighBuffers } from '../src/engine/light'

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
