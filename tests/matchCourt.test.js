import { expect, test } from 'vitest'
import { court, faceFromYaw, inBox, yawFromFace } from '../src/match/court.js'
import { kickVelocity, strike, newMatch } from '../src/gameplay/soccer.js'
import { pitches } from '../src/world/athletics/pitches.js'

test('a court carries half sizes and goal measures for its format', () => {
  expect(court(0, 3)).toEqual({
    pitch: 0, format: 3, side: 3, length: 36, width: 24, halfLength: 18, halfWidth: 12,
    goalHalf: 2.4, goalHeight: 2.2, netDepth: 1.5, boxDepth: 6, boxHalf: 9, circle: 4, spot: 7, gap: 4,
  })
  expect(court(1)).toMatchObject({ pitch: 1, format: 3 })
  expect(Object.isFrozen(court(0, 2))).toBe(true)
})

test('the full format takes the painted pitch', () => {
  for (const [i, [, , , length, width]] of pitches.entries())
    expect(court(i, 'full')).toMatchObject({ length, width, halfLength: length / 2, goalHalf: 3.66, goalHeight: 2.44, netDepth: 2 })
})

test('an unknown pitch or format is refused', () => {
  expect(() => court(0, 4)).toThrow(/format/)
  expect(() => court(2, 3)).toThrow(/pitch/)
  expect(() => court(0, 'toString')).toThrow(/format/)
})

test('facing follows the way a free kick goes, on both pitches', () => {
  for (const pitch of [0, 1])
    for (const yaw of [0, 0.7, -2.5, 3.1]) {
      const { vx, vz } = kickVelocity(yaw, 0, false)
      const ball = strike(newMatch()[pitch], { vx, vz })
      const speed = Math.hypot(ball.du, ball.dv)
      const [fu, fv] = faceFromYaw(pitch, yaw)
      expect(fu).toBeCloseTo(ball.du / speed)
      expect(fv).toBeCloseTo(ball.dv / speed)
      const back = yawFromFace(pitch, fu, fv)
      expect(Math.abs(back)).toBeLessThanOrEqual(Math.PI + 1e-9)
      expect(Math.sin(back)).toBeCloseTo(Math.sin(yaw))
      expect(Math.cos(back)).toBeCloseTo(Math.cos(yaw))
    }
})

test('each end has its own box', () => {
  const c = court(0, 3)
  expect(inBox(c, 1, 15, 0)).toBe(true)
  expect(inBox(c, -1, -15, -8.9)).toBe(true)
  expect(inBox(c, -1, 15, 0)).toBe(false)
  expect(inBox(c, 1, 11.9, 0)).toBe(false)
  expect(inBox(c, 1, 12, 9)).toBe(true)
  expect(inBox(c, 1, 15, 9.1)).toBe(false)
  // The ball is still in play while part of it is on the line.
  expect(inBox(c, 1, 18.1, 0)).toBe(true)
  expect(inBox(c, 1, 18.5, 0)).toBe(false)
})
