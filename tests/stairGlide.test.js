import { expect, test } from 'vitest'
import { glide } from '../src/gameplay/motion'

// Treads 0.4 m deep rising 0.15 m going east, from x = 0 to x = 4.
const stairs = (x) => 0.15 * Math.max(0, Math.min(10, Math.floor(x / 0.4)))

function walk(speed, fps, floorAt = stairs, from = -1, to = 5) {
  const state = {}, seen = []
  const dt = 1 / fps
  for (let x = from; x <= to; x += speed * dt)
    seen.push({ x, floor: floorAt(x), eye: glide(state, floorAt, x, 0, speed * dt, 0, floorAt(x), dt) })
  return { seen, state }
}
const biggest = (seen, key) => Math.max(...seen.slice(1).map((s, i) => Math.abs(s[key] - seen[i][key])))

test('climbing follows the line of the stair instead of jumping each riser', () => {
  for (const fps of [30, 60, 120]) {
    const { seen } = walk(5, fps)
    expect(biggest(seen, 'floor')).toBeCloseTo(0.15)
    // The slope itself, plus at most two of the samples along a tread.
    expect(biggest(seen, 'eye'), `${fps} fps`).toBeLessThan((5 / fps) * (0.15 / 0.4) + 2 * 0.15 / 25)
    // Never far from the tread underfoot.
    for (const s of seen) expect(Math.abs(s.eye - s.floor)).toBeLessThan(0.1)
  }
})

test('standing still settles onto the tread underfoot', () => {
  const { state } = walk(5, 60, stairs, -1, 2.02)
  let eye
  for (let i = 0; i < 40; i++) eye = glide(state, stairs, 2.02, 0, 0, 0, stairs(2.02), 1 / 60)
  expect(eye).toBeCloseTo(stairs(2.02), 3)
})

test('a drop or a wall beside the way is not averaged in', () => {
  const ledge = (x) => (x < 2 ? 0 : -1.2)
  const { seen } = walk(5, 60, ledge, 0, 1.95)
  for (const s of seen) expect(s.eye).toBe(0)
})

test('flat ground is left exactly as it is', () => {
  for (const s of walk(5, 60, () => 3.25).seen) expect(s.eye).toBe(3.25)
})
