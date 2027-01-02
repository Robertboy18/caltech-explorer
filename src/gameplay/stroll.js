// Distance is measured along a single checked footway. Keep the same
// one-metre buffer at either end for standing, turning and rejoining.
const rampSeconds = 0.5
// The legs swing this many radians to a metre of a walker's step count.
export const stridePhase = 4.6
const stopSeconds = (id) => (id % 4 === 1 ? 1.6 + 0.36 * (id % 5) : 0.12)
const span = (person, length) => length - 2 + (rampSeconds + stopSeconds(person.id)) * person.speed

// The share of walkers outdoors at each hour, Pacific time: the whole crowd
// through the working day, thinning through the evening to a few overnight.
const crowd = [
  0.14, 0.1, 0.08, 0.07, 0.07, 0.09, 0.18, 0.35, 0.65, 0.9, 1, 1,
  1, 1, 1, 1, 1, 0.9, 0.8, 0.65, 0.5, 0.38, 0.28, 0.2,
]

// The share of the crowd about at an hour, for those who are not walking.
export const crowdAt = (hour) => crowd[hour] ?? 1

// Who is outdoors. Each walker has a fixed place in line (the golden ratio
// spreads neighbouring ids apart), so a busier hour only ever adds people.
// The Mall meeting stays, and those walking home are twice as likely to be out.
export function turnout(id, period, moved, hour) {
  // A room server that sends no hour still counts by the four daily periods.
  if (hour === undefined) return period !== 3 || moved || id % 3 !== 1
  return id === 0 || (id * 0.6180339887) % 1 < crowd[hour] * (moved ? 2 : 1)
}

export function paceRoute(person, step, length, out = {}) {
  const leg = span(person, length)
  const ramp = rampSeconds * person.speed
  const distance = length - 2
  const t = step / leg + person.phase
  const u = (t - Math.floor(t)) * leg
  const reverse = Math.floor(t) % 2 !== 0
  const remaining = Math.max(0, distance + ramp - u)
  // Ease in and out with constant acceleration. The stance remains
  // planted during a pause. The facing angle spans both sides of the turn.
  const d =
    u < ramp
      ? (u * u) / (2 * ramp)
      : remaining < ramp
        ? distance - (remaining * remaining) / (2 * ramp)
        : u - 0.5 * ramp
  const halfTurn = Math.min(1, u / ramp, (leg - u) / ramp)
  const eased = 1 - halfTurn * halfTurn * (3 - 2 * halfTurn)
  const hand = person.id % 2 === 0 ? 1 : -1
  out.rotation = (reverse ? Math.PI : 0) + hand * (u < ramp ? -1 : 1) * eased * 0.5 * Math.PI
  out.reverse = reverse
  out.u = 1 + (reverse ? distance - d : d)
  out.pace = Math.min(1, u / ramp, remaining / ramp)
  return out
}

// Invert the acceleration curve when a walker has left to help with the
// cannon. The next ordinary frame must start from the point they reached.
export function rejoinPhase(person, step, length, u) {
  const ramp = rampSeconds * person.speed
  const distance = length - 2
  const d = Math.max(0, Math.min(distance, u - 1))
  const position =
    d < ramp / 2
      ? Math.sqrt(2 * ramp * d)
      : distance - d < ramp / 2
        ? distance + ramp - Math.sqrt(2 * ramp * (distance - d))
        : d + ramp / 2
  return ((((position - step) / span(person, length)) % 2) + 2) % 2
}
