import { expect, test } from 'vitest'
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene } from 'three'
import stars from '../public/data/stars.json'
import { atmosphere } from '../src/engine/sky'
import { pasadenaTime } from '../src/engine/astro'

// The hemisphere colours the sky sets for one Pasadena instant, in linear RGB.
function fillAt(local) {
  const scene = new Scene()
  scene.fog = { color: new Color(), density: 0 }
  const ambient = new HemisphereLight()
  const renderer = { shadowMap: {}, getPixelRatio: () => 1, getSize: (v) => v.set(1280, 720) }
  const update = atmosphere(scene, new DirectionalLight(), ambient, stars, renderer)
  update(pasadenaTime(local), new PerspectiveCamera())
  const { color: sky, groundColor: ground, intensity } = ambient
  // A vertical face gets the mean of the two.
  const wall = sky.clone().add(ground).multiplyScalar(0.5)
  return { sky, ground, wall, intensity }
}
const light = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b

test('by day a shaded wall is filled neutral to warm, never blue or mauve', () => {
  for (const local of ['2026-12-18T13:30', '2026-06-18T13:30']) {
    const { wall } = fillAt(local)
    expect(wall.b).toBeLessThanOrEqual(wall.r)
    // Green below both of the others is what turns cream stucco mauve.
    expect(wall.g).toBeGreaterThanOrEqual(wall.b)
  }
})

test('by night porch ceilings and door reveals are lit a warm dark grey, not violet', () => {
  const { ground } = fillAt('2026-12-18T21:30')
  expect(ground.r).toBeGreaterThanOrEqual(ground.b)
  expect(light(ground)).toBeGreaterThan(0.1)
})
