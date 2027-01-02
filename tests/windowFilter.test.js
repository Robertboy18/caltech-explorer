import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { selectWindowFilter, windowFilter } from '../src/engine/windowFilter'
import { profiles } from '../src/engine/quality'

test('the maximum reflection filter follows a live quality switch for every existing glass material', () => {
  const glass = { uniforms:{} }, stone = { uniforms:{} }
  windowFilter(glass)
  windowFilter(stone)
  expect(glass.uniforms.sharpWindows).toBe(stone.uniforms.sharpWindows)
  for (const level of ['maximum', 'auto', ...Object.keys(profiles), 'high']) {
    selectWindowFilter(level)
    expect(glass.uniforms.sharpWindows.value).toBe(level==='maximum')
  }
})

test('near glass wraps only the panoramic axis before mip selection and retains the distant bias', () => {
  const src=windowFilter({uniforms:{}})
  expect(src).toContain('textureGrad')
  expect(src).toContain('dx.x -= floor(dx.x + .5)')
  expect(src).toContain('dy.x -= floor(dy.x + .5)')
  expect(src).not.toMatch(/d[xy]\.y -=/)
  expect(src).toContain('texture2D(environmentStrip,coord,1.55)')
  for(const change of [.998,-.998,.002,-.002]) {
    const wrapped=change-Math.floor(change+.5)
    expect(Math.abs(wrapped)).toBeCloseTo(.002)
  }
})

test('the glazing filter integrates full periods before wrapping the mullion coordinate', () => {
  const code = windowFilter({uniforms:{}})
  expect(code).toContain('float stripeCoverage(')
  expect(code).toContain('fwidth(phase)')
  expect(code).not.toContain('fwidth(fract(')
})

test('every mip-selecting sky lookup takes a coordinate with no jump toward -X', () => {
  const code = windowFilter({uniforms:{}})
  const [, a, b] = code.match(/float skyTurn\(vec3 r\)\s*\{\s*float a=([^;]+);\s*float b=([^;]+);/)
  expect(code).toContain('return fwidth(a)>fwidth(b)+.001?b:a;')
  const first = new Function('r', 'atan', 'return ' + a)
  const second = new Function('a', 'fract', 'return ' + b)
  const fract = (v) => v - Math.floor(v)
  const at = (x, z) => {
    const u = first({ x, z }, Math.atan2)
    return [u, second(u, fract)]
  }
  // Two neighbouring pixels either side of -X: one coordinate stays continuous.
  const [north, south] = [at(-1, 0.001), at(-1, -0.001)]
  expect(Math.abs(north[0] - south[0])).toBeGreaterThan(0.99)
  expect(Math.abs(north[1] - south[1])).toBeLessThan(0.001)
  // Both name the same texel of the repeating strip, here and elsewhere.
  for (const [x, z] of [[-1, 0.001], [1, 0.001], [1, -0.001], [0, 1], [0, -1]]) {
    const [u, v] = at(x, z)
    expect(Math.abs(Math.round(u - v) - (u - v))).toBeLessThan(1e-9)
  }
  const glazing = readFileSync('src/materials/glazing.js', 'utf8')
  for (const line of glazing.split('\n').filter((l) => /vec2 (uv|coord)=vec2\(.*(atan|skyTurn)/.test(l))) {
    // textureLod picks its own level, so the jump cannot collapse it.
    if (!line.includes('.48+.73*ray.y')) expect(line).toContain('vec2(skyTurn(')
  }
  expect(glazing.match(/skyTurn\(/g)).toHaveLength(3)
})
