import { expect, test } from 'vitest'
import { lookScale } from '../src/app/drag'

test('a swipe across a phone turns about half way round', () => {
  // Capped, so a narrow screen does not become twitchy.
  expect(lookScale('touch', 390)).toBe(.008)
  expect(lookScale('touch', 844) * 844).toBeCloseTo(Math.PI)
})

test('a wide screen, a mouse and a pen keep the usual rate', () => {
  expect(lookScale('touch', 1366)).toBe(.003)
  for (const kind of ['mouse', 'pen', undefined]) expect(lookScale(kind, 390)).toBe(.003)
})
