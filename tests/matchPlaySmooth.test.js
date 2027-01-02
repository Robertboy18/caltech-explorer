// The sim steps 60 times a second and screens do not: what is drawn must still
// move evenly, frame for frame.
import { describe, expect, test } from 'vitest'
import { assign, createMatch } from '../src/match/state.js'
import { ME } from '../src/matchPlay/solo.js'
import { rig } from './matchPlayRig.js'
import { game } from './matchPlayWiringRig.js'

/** A live match with the ball rolling across an empty part of the court. */
function rolling() {
  const s = assign(createMatch({ seed: 7 }), 1, ME)
  const players = s.players.map((p) => ({ ...p, u: p.team ? 14 : -14, v: -9 }))
  return { ...s, phase: 'live', players, ball: { u: -8, v: 9, h: 0.17, du: 6, dv: 0, dh: 0 } }
}

/** How far the drawn ball goes each frame, per millisecond of that frame. */
function paces(intervals) {
  const { host, frame, stand } = rig({ state: rolling() })
  stand(-10, -9)
  host.view(0)
  frame(0)
  let at
  // The first ticks have nothing to draw between yet.
  for (let i = 0; i < 6; i++) at = frame(intervals[i % intervals.length]).ball.u
  return Array.from({ length: 60 }, (_, i) => {
    const ms = intervals[i % intervals.length]
    const next = frame(ms).ball.u
    const pace = ((next - at) * 1000) / ms
    at = next
    return pace
  })
}

test('the ring under me keeps up with my feet on a fast screen', () => {
  const { frame, stand, host } = rig({ state: rolling() })
  stand(-10, -9)
  host.view(0)
  for (let i = 1; i <= 20; i++) {
    stand(-10 + i * 0.06, -9)
    const view = frame(8.3)
    expect(view.players[view.me].u).toBeCloseTo(-10 + i * 0.06)
  }
})

test('every frame of a moving match is drawn, and a paused one is not redrawn', () => {
  const { start, frame, press } = game()
  start()
  // Less than a tick on: nothing has stepped, but the picture has moved.
  expect(frame(true, 4)).toBe(true)
  expect(frame(true, 4)).toBe(true)
  press('Escape')
  frame()
  expect(frame()).toBe(false)
})

describe.each([
  ['a 60 Hz screen with a coarse clock', [16.6, 16.7, 16.7]],
  ['a 120 Hz screen', [8.3, 8.4, 8.3]],
  ['an uneven frame rate', [14, 20, 11, 22]],
])('on %s', (_, intervals) => {
  test('the ball moves every frame at its own speed', () => {
    const seen = paces(intervals)
    for (const [i, pace] of seen.entries()) {
      expect(pace).toBeGreaterThan(3)
      // It slows as it rolls, but never lurches.
      if (i) expect(Math.abs(pace - seen[i - 1])).toBeLessThan(0.5)
    }
  })
})
