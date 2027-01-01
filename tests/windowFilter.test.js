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
