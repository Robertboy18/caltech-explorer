import { expect, test } from 'vitest'
import { arrivalRadius, approaches, walkArrivalRadius } from '../src/wayfinding/approaches'

test('bike guidance does not stop at the stone wall below Linde', () => {
  const [goal] = approaches({ code: '024' })
  const path = { bike: true, goal }
  expect(arrivalRadius(path)).toBe(0.95)
  // Direct in plan, but the ramp runs back and around the guard.
  expect(goal.position[1] - 124.1).toBeGreaterThan(arrivalRadius(path))
  expect(arrivalRadius({ bike: false, goal })).toBe(0.95)
})
test('dismounts retain room before a separate walking leg', () => {
  expect(
    arrivalRadius({
      bike: true,
      goal: { walkRadius: 0.75 },
      finish: [
        [0, 0],
        [0, 12],
      ],
    }),
  ).toBe(2.2)
  expect(arrivalRadius({ bike: true, goal: {} })).toBe(2.2)
  expect(arrivalRadius({ bike: false, goal: {} })).toBe(walkArrivalRadius)
  expect(arrivalRadius({ indoor: true, goal: {} })).toBe(0.53)
})
