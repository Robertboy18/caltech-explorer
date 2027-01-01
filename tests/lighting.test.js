import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { inside } from '../src/gameplay/geo'
import {
  isBulb, lampGlow, lamps, lightMap, poolShader, poolSource, poolUniforms,
} from '../src/engine/lighting'
import { mallFurniture } from '../src/world/grounds/plazas'
import { pathLamps } from '../src/world/grounds/pathLamps'
import { pondPaving } from '../src/world/grounds/surfaces'
import { mallBarrier } from '../src/world/hall/mall'
import { lightTexel } from './lightTexel'

test('each light footprint follows the highest surface under the fixture', () => {
  const floor = (y) => [-2, y, -2, 3, y, -2, -2, y, 3]
  const p = [...floor(2), ...floor(5), ...floor(1)]
  const map = lightMap([[0, 4, 0]], () => 0, [{ p, count: p.length / 3 }])
  const mid = map.userData.window.z / 2
  const texel = (i, channel) => lightTexel(map, mid + i, mid, channel)
  expect(texel(0, 0)).toBeGreaterThan(0)
  expect(texel(0, 1)).toBe(110) // two metre landing, below the canopy
  expect(texel(6, 1)).toBe(100) // adjacent ground
  expect(texel(20, 0)).toBe(0) // outside the light
  expect(isBulb('#ffd698')).toBe(true)
})

// Almost all of the 2 km square is dark, so only the lit part is stored.
test('the light map stores the lit window of the grid, with a dark rim', () => {
  const lamp = [-120, 3, 40],
    far = [260, 6, -310]
  const flat = [[-125, 1, 35, -115, 1, 35, -125, 1, 45]]
  const survey = flat.map((p) => ({ p, count: p.length / 3 }))
  const one = lightMap([lamp], () => 0, survey, true),
    both = lightMap([lamp, far, [500, 0, 500]], () => 0, survey, true)
  const n = 2048
  expect(one.userData.window.z).toBe(n)
  // A lamp lights a few metres. Nothing as large as the grid is allocated.
  expect(one.image.data.length).toBe(4 * one.image.width * one.image.height)
  expect(one.image.width).toBeLessThan(20)
  // Two lamps need the rectangle that spans both, and no more. The third
  // hangs on the ground and lights nothing.
  expect(both.image.width).toBeGreaterThan(380)
  expect(both.image.width).toBeLessThan(420)
  expect(both.image.height).toBeLessThan(400)
  // Values are fixed to the world, whatever the window around them.
  const i = Math.floor((0.5 + lamp[0] / 2000) * n),
    j = Math.floor((0.5 - lamp[2] / 2000) * n)
  let lit = 0
  for (let b = -10; b <= 10; b++)
    for (let a = -10; a <= 10; a++)
      for (const channel of [0, 1, 2, 3]) {
        const value = lightTexel(one, i + a, j + b, channel)
        expect(lightTexel(both, i + a, j + b, channel)).toBe(value)
        lit += value > 0
      }
  expect(lit).toBeGreaterThan(20)
  // Clamped sampling past the window repeats its rim, which must be dark.
  for (const { data, width, height } of [one.image, both.image])
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (!x || !y || x === width - 1 || y === height - 1)
          expect(data.slice(4 * (y * width + x), 4 * (y * width + x) + 4)
            .reduce((sum, v) => sum + v, 0)).toBe(0)
  const dark = lightMap([], () => 0, [], true).image
  expect([dark.width, dark.height, ...dark.data]).toEqual([1, 1, 0, 0, 0, 0])
})

// Walls and ceilings have no receiver height. They fade with the rise to the
// bulb, which the map carries beside the intensity.
test('each light texel stores the height of its strongest bulb', () => {
  const map = lightMap([[0, 3, 0], [4, 8, 0]], () => 0)
  const mid = map.userData.window.z / 2
  const texel = (i, channel) => lightTexel(map, mid + i, mid, channel)
  // Byte 115 is 3 m and byte 140 is 8 m, whichever lamp is baked last.
  expect([texel(0, 2), texel(0, 3)]).toEqual([115, 255])
  expect([texel(8, 2), texel(8, 3)]).toEqual([140, 255])
  const reversed = lightMap([[4, 8, 0], [0, 3, 0]], () => 0)
  expect(reversed.image.data).toEqual(map.image.data)
  expect([texel(40, 2), texel(40, 3)]).toEqual([0, 0])
})

test('a floodlight records its height where its throw is the strongest', () => {
  const map = lightMap([[0, 12, 0, 20, .4], [6, 3, 0]], () => 0)
  const mid = map.userData.window.z / 2
  const height = (i) => lightTexel(map, mid + i, mid, 2) / 5 - 20
  expect(height(-10)).toBe(12)
  expect(height(12)).toBe(3)
})

test('planting and parked cars look the lamps up at their own vertices', () => {
  const shader = {
    uniforms: {},
    vertexShader: 'void main(){\n#include <project_vertex>\n}',
    fragmentShader: 'void main(){\n#include <opaque_fragment>\n}',
  }
  lampGlow(shader)
  expect(shader.uniforms.poolsMap).toBe(lamps.pools)
  expect(shader.uniforms.lampNight).toBe(lamps.night)
  expect(shader.vertexShader).toContain('instanceMatrix*lampPoint')
  expect(shader.fragmentShader.indexOf('lampLight*diffuseColor.rgb'))
    .toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'))
})

test('the three night shaders share the window with the map', () => {
  const pools = poolSource(),
    shader = { uniforms: {} }
  poolUniforms(shader, pools)
  expect(shader.uniforms.poolsMap).toBe(pools)
  expect(shader.uniforms.poolsWindow).toBe(pools.window)
  expect(poolShader).toContain('uniform vec3 poolsWindow;')
})

test('walkway lamp bases stay within their individual mapped paths and planting beds', () => {
  const { surfaces } = JSON.parse(readFileSync('public/data/campus.json'))
  const paths = surfaces.filter(([kind]) => kind === 'Path')
  for (const [x,z,w,d] of pondPaving)
    paths.push(['Path', [[x,z],[x+w,z],[x+w,z+d],[x,z+d]]])
  const posts = []
  mallFurniture(
    {
      box() {},
      shape(g, x, y, z, w, h, d, c) {
        if (isBulb(c)) posts.push([x, z])
      },
      cyl(x, y, z, r, h, c) {
        if (isBulb(c)) posts.push([x, z])
      },
    },
    () => 0,
  )
  // The roof lights the Mall. The southbound walk and pond photographs
  // also show unobstructed approaches to the groves and Ramo doors.
  expect(pathLamps).toHaveLength(77)
  expect(posts).toEqual(pathLamps)
  for (const [x, z] of posts) {
    for (const [dx, dz] of [
      [0.16, 0],
      [-0.16, 0],
      [0, 0.16],
      [0, -0.16],
    ]) {
      const paved = paths.some(
        ([, ring, ...holes]) =>
          inside(ring, x + dx, z + dz) &&
          !holes.some((h) => inside(h, x + dx, z + dz)),
      )
      // The two documented Moore Walk posts stand on the planted side of
      // the border. Require their entire base to clear the pavement.
      const bed = x === 98.41 && z === -266.5 ? 338 : x === 110.58 && z === -266.48 ? 341 : 0
      if (bed) {
        expect(paved).toBe(false)
        expect(inside(surfaces[bed][1], x + dx, z + dz)).toBe(true)
      } else expect(paved, `lamp at ${x}, ${z}`).toBe(true)
    }
  }
})

test('path lamp caps clear the roofs of the Mall and Hall arcades', () => {
  // At roof height the full span is solid, including the gaps between piers.
  for (const [x, z] of pathLamps)
    expect(mallBarrier(x, z, 5, .34), `lamp at ${x}, ${z}`).toBe(false)
})

test('added path lights leave space even between adjacent routes', () => {
  for (const [i, [x, z]] of pathLamps.entries()) {
    for (const [a, b] of pathLamps.slice(0, i)) {
      // These two smaller shielded fixtures are measured separately from
      // the estimated route lights. Require the observed span and line.
      if (x === 98.41 && a === 110.58) {
        expect(Math.hypot(x - a, z - b)).toBeCloseTo(12.17, 3)
        expect(Math.abs(z-b)).toBeCloseTo(.02, 3)
      } else expect(Math.hypot(x - a, z - b)).toBeGreaterThan(15)
    }
  }
})

test('out-of-order and overlapping fixture ranges exclude just those faces', () => {
  const floor = y => [-2,y,-2, 3,y,-2, -2,y,3]
  const p = [4,3,1,5,6].flatMap(floor)
  const bake = batch => lightMap([[0,8,0]], () => 0, [batch]).image.data
  expect(bake({p, count:15, unlit:[[9,15],[0,6],[3,6]]})).toEqual(bake({p:floor(1),count:3}))
})
