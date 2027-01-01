import { test, expect, vi } from 'vitest'
import * as T from 'three'
import stars from '../public/data/stars.json'
import { planets } from '../src/engine/astro'
import { skyGuide, starNames } from '../src/engine/skyGuide'

function guideScene() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(70, 2, .1, 30000)
  const horizon = new T.Matrix3()
  const positions = new T.BufferAttribute(new Float32Array((stars.length + planets.length) * 3), 3)
  // All labels compete for the same spot just above the horizon.
  for (let i = 0; i < positions.count; i++) positions.setXYZ(i, 0, .25, -1)
  const magnitudes = Float32Array.from([...stars.map(s => s[2]), ...planets.map(() => 1)])
  const guide = skyGuide(scene, {
    viewport: { value: new T.Vector2(1280, 640) }, horizon: { value: horizon }, limit: { value: 6 },
  }, '', stars, positions, planets)
  const render = (options, visible = true, mags = magnitudes) => guide(camera, options, visible, mags)
  const names = () => scene.children.filter(m => m.isMesh && m.visible)
    .map(m => m.material.uniforms.glyph.value.image.text)
  return { render, names, positions, horizon, magnitudes }
}

test('unchanged sky positions need no repeated catalog reads or label ranking', () => {
  const { render, positions, magnitudes, horizon } = guideScene()
  horizon.elements[4] = -1 // Below the horizon, so no labels need brightness checks.
  const options = { lines: true, names: true, planets: true }
  render(options)
  const getX = vi.spyOn(positions, 'getX')
  let reads = 0
  render(options, true, new Proxy(magnitudes, { get: (m, i) => { reads++; return m[i] } }))
  expect([reads, getX.mock.calls.length]).toEqual([0, 0])
  positions.needsUpdate = true
  render(options)
  expect(getX.mock.calls.length).toBeGreaterThanOrEqual(Object.keys(starNames).length)
})

test('overlapping labels still follow priority, moving planets, horizon and visibility', () => {
  const { render, names, positions, horizon, magnitudes } = guideScene()
  vi.stubGlobal('document', { createElement: () => ({
    getContext() { return { fillText: text => { this.text = text } } },
  }) })
  try {
    const options = { lines: true, names: true, planets: true }
    render(options)
    expect(names()).toEqual(['Mercury'])
    magnitudes[stars.length] = 10
    render(options)
    expect(names()).toEqual(['Venus'])
    positions.setXYZ(stars.length + 1, 0, -.25, -1)
    positions.needsUpdate = true
    render(options)
    expect(names()).toEqual(['Mars'])
    render({ lines: true, names: true })
    expect(names()).toEqual(['Sirius'])
    render({ lines: true })
    expect(names()).toEqual(['Ursa Major'])
    render(options, false)
    expect(names()).toEqual([])
    horizon.elements[4] = -1
    render(options)
    expect(names()).toEqual(['Venus'])
  } finally {
    vi.unstubAllGlobals()
  }
})
