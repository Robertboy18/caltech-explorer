// The music follows the sky being shown, not only its clock: a winter evening
// starts long before a summer one.
import { solar, localDateTime } from '../engine/astro'

export function poolAt(ms) {
  const { elevation } = solar(ms)
  if (elevation < -6) return 'night'
  const hour = Number(localDateTime(ms).slice(11, 13))
  if (hour < 11) return 'morning'
  return elevation < 10 || hour >= 17 ? 'evening' : 'day'
}

// Five minutes of sky that no clock accounts for means someone moved it.
const leap = 5 * 60000

/**
 * Describe the sky on each call, noticing when it was moved by hand rather than
 * by its clock. `read` returns the instant shown and the clock's speed.
 */
export function skyWatch(read, wall = () => Date.now()) {
  let last
  return () => {
    const { ms, speed, held } = read()
    const now = wall()
    const expected = last && last.ms + (now - last.wall) * last.speed
    const jumped = !!last && Math.abs(ms - expected) > leap + Math.abs(last.speed) * 2000
    last = { ms, speed, wall: now }
    return { period: poolAt(ms), speed: Math.abs(speed), jumped, held }
  }
}
