// The canvas gets multisampling only when the launch quality draws straight
// to it. Passes that draw direct later still need smooth edges.
import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { canvasAntialias, photographicLight } from '../src/light'

function fake(antialias) {
  let target = null
  const draws = []
  return {
    draws,
    autoClear: true,
    capabilities: { maxSamples: 4 },
    getContext: () => ({ getContextAttributes: () => ({ antialias }) }),
    getDrawingBufferSize: (size) => size.set(320, 200),
    getRenderTarget: () => target,
    setRenderTarget: (next) => (target = next),
    clearDepth() {},
    render: (object) => draws.push({ object, target }),
  }
}

test('only a desktop that launches on a direct path asks for a multisampled canvas', () => {
  for (const level of ['low', 'performance']) expect(canvasAntialias(false, level)).toBe(true)
  for (const level of ['balanced', 'high', 'maximum']) expect(canvasAntialias(false, level)).toBe(false)
  for (const level of ['low', 'performance', 'high']) expect(canvasAntialias(true, level)).toBe(false)
})

test.each([
  ['the Low campus', (paint, scene, cam) => paint(scene, cam, true)],
  ['an unlit court', (paint, scene, cam) => paint.direct(scene, cam)],
])('%s is multisampled, encoded as on the canvas, then copied to it', (_, draw) => {
  const renderer = fake(false),
    scene = new T.Scene()
  draw(photographicLight(renderer, true), scene, new T.PerspectiveCamera())
  expect(renderer.draws).toHaveLength(2)
  const [drawn, copied] = renderer.draws
  expect(drawn.object).toBe(scene)
  const target = drawn.target
  expect(target.samples).toBe(4)
  expect([target.width, target.height]).toEqual([320, 200])
  // Three encodes and blends as for the canvas only with these three.
  expect(target.isXRRenderTarget).toBe(true)
  expect(target.texture.colorSpace).toBe(T.SRGBColorSpace)
  expect(target.texture.internalFormat).toBe('RGBA8')
  expect(copied.target).toBeNull()
  expect(copied.object.material.uniforms.frameMap.value).toBe(target.texture)
  expect(renderer.getRenderTarget()).toBeNull()
})

test.each([
  ['a multisampled canvas', true, true],
  ['a phone', false, false],
])('%s draws Low straight to the canvas', (_, antialias, smooth) => {
  const renderer = fake(antialias),
    scene = new T.Scene(),
    paint = photographicLight(renderer, smooth)
  paint(scene, new T.PerspectiveCamera(), true)
  paint.direct(scene, new T.PerspectiveCamera())
  expect(renderer.draws).toEqual([
    { object: scene, target: null },
    { object: scene, target: null },
  ])
})

test('the smoothing target is released once High draws to its own', () => {
  const renderer = fake(false),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(),
    paint = photographicLight(renderer, true)
  paint(scene, cam, true)
  const target = renderer.draws[0].target
  const dispose = vi.spyOn(target, 'dispose')
  paint(scene, cam, false)
  expect(dispose).toHaveBeenCalledOnce()
  paint(scene, cam, false)
  expect(dispose).toHaveBeenCalledOnce()
})
