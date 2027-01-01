import { afternoon, solar } from '../engine/astro'

/**
 * The clock a visit starts with: the real time at Caltech, unless this visitor
 * asked to always start in daylight.
 * @param {string|null} preference 'live' or 'afternoon'
 * @param {number} now
 */
export function openingClock(preference, now) {
  return preference === 'afternoon'
    ? { ms: afternoon(now), live: false }
    : { ms: now, live: true }
}

// Past civil twilight's first half, when the campus reads as night.
export const darkOutside = (ms) => solar(ms).elevation < -4
